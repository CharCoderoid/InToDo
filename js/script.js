import { auth, db } from "./config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { 
    doc, getDoc, collection, addDoc, getDocs, updateDoc, deleteDoc 
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const inputItem = document.getElementById("input-box");
const dateItem = document.getElementById("date-box");
const courseItems = document.getElementById("course");
const taskList = document.getElementById("task-list"); 
const now = document.getElementById("today");
const welcomeMsg = document.getElementById("greetings"); // Optional greeting element in index.html
const logoutBtn = document.getElementById("logout-btn");     // Optional logout button in index.html

const today = new Date(); 
if (now) now.textContent = formatDate(today);

let currentUser = null;

// 1. Check Auth State & Load Profile + Tasks
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        await loadUserProfile(user.uid);
        await loadTasks(user.uid);
    } else {
        window.location.href = "login.html";
    }
});

// 2. Fetch firstName and courses from setup.js
async function loadUserProfile(uid) {
    try {
        const userSnap = await getDoc(doc(db, "users", uid));
        if (userSnap.exists()) {
            const userData = userSnap.data();

            if (welcomeMsg) {
                welcomeMsg.textContent = `Welcome back, ${userData.firstName}!`;
            }

            // Populate the #course dropdown with the user's saved courses
            if (courseItems && Array.isArray(userData.courses)) {
                courseItems.innerHTML = `<option value="" disabled selected>Select a course</option>`;
                userData.courses.forEach((courseName) => {
                    const option = document.createElement("option");
                    option.value = courseName;
                    option.textContent = courseName;
                    courseItems.appendChild(option);
                });
            }
        } else {
            window.location.href = "setup.html";
        }
    } catch (error) {
        console.error("Error loading profile:", error);
    }
}

// 3. Load saved tasks from Firestore on page load
async function loadTasks(uid) {
    try {
        const tasksCol = collection(db, "users", uid, "tasks");
        const querySnapshot = await getDocs(tasksCol);
        
        // Clear existing task rows (keep header row if taskList is the <table> itself)
        while (taskList.rows.length > 1) {
            taskList.deleteRow(1);
        }

        querySnapshot.forEach((docSnap) => {
            renderTaskRow(docSnap.id, docSnap.data());
        });
    } catch (error) {
        console.error("Error loading tasks:", error);
    }
}

// 4. Add a new task to Firestore and render it
async function addItem() {
    if (!currentUser) return;

    const input = inputItem.value.trim();
    const course = courseItems.value;
    const dueDate = dateItem.value;

    if (!input || !dueDate) {
        alert("Please fill out the task and due date");
        return;
    }

    const newTaskData = {
        task: input,
        course: course,
        dueDate: dueDate, // Store raw YYYY-MM-DD so date inputs & calculations stay accurate
        completed: false
    };

    try {
        const docRef = await addDoc(collection(db, "users", currentUser.uid, "tasks"), newTaskData);
        renderTaskRow(docRef.id, newTaskData);
        
        inputItem.value = ""; 
        dateItem.value = ""; 
    } catch (error) {
        console.error("Error adding task:", error);
    }
}

// 5. Render a single row and wire up Firestore updates/deletes
function renderTaskRow(taskId, taskData) {
    const dateObj = new Date(`${taskData.dueDate}T23:59:00`);
    const formatDue = formatDate(dateObj); 
    const daysLeft = calculateDate(dateObj);

    const tr = document.createElement("tr");
    if (taskData.completed) tr.classList.add("completed");

    tr.innerHTML = ` 
        <td><input type="checkbox" class="checkbox" ${taskData.completed ? "checked" : ""}></td>
        <td class="task">${taskData.task}</td> 
        <td class="course">${taskData.course}</td> 
        <td class="date" data-raw-date="${taskData.dueDate}">${formatDue}</td> 
        <td class="timeCount">${daysLeft}</td>
        <td class="deleteBtn">⌫</td>
    `;

    taskList.appendChild(tr);

    const taskRef = doc(db, "users", currentUser.uid, "tasks", taskId);
    const check = tr.querySelector(".checkbox");
    const del = tr.querySelector(".deleteBtn");
    const taskCell = tr.querySelector(".task");
    const dateCell = tr.querySelector(".date");
    const timeCountCell = tr.querySelector(".timeCount");
    const courseCell = tr.querySelector(".course");

    // Toggle completed status in Firestore
    check.addEventListener("click", async function () {
        tr.classList.toggle("completed", check.checked);
        await updateDoc(taskRef, { completed: check.checked });
    });

    // Delete task from Firestore
    del.addEventListener("click", async function () {
        if (confirm("Are you sure you want to delete this task?")) {
            await deleteDoc(taskRef);
            tr.remove();
        }
    });

    // Edit task name
    taskCell.addEventListener("click", function () {
        if (taskCell.querySelector("input")) return;
        const updateTask = document.createElement("input"); 
        updateTask.type = "text";
        updateTask.value = taskCell.textContent; 

        taskCell.textContent = "";
        taskCell.appendChild(updateTask);
        updateTask.focus(); 

        async function saveTask() {
            const updated = updateTask.value.trim(); 
            if (updated !== "") {
                taskCell.textContent = updated;
                check.checked = false;
                tr.classList.remove("completed");
                await updateDoc(taskRef, { task: updated, completed: false });
            } else {
                taskCell.textContent = taskData.task;
            }
        }

        updateTask.addEventListener("blur", saveTask);
        updateTask.addEventListener("keydown", (e) => {
            if (e.key === "Enter") updateTask.blur();
        });
    });

    // Edit due date
    dateCell.addEventListener("click", function () {
        if (dateCell.querySelector("input")) return;
        const editInput = document.createElement("input");
        editInput.type = "date"; 
        editInput.value = dateCell.dataset.rawDate;
        
        dateCell.textContent = "";
        dateCell.appendChild(editInput);
        editInput.focus();

        async function saveDate() {
            if (editInput.value) {
                const newDateObj = new Date(`${editInput.value}T23:59:00`);
                dateCell.textContent = formatDate(newDateObj); 
                timeCountCell.textContent = calculateDate(newDateObj);
                dateCell.dataset.rawDate = editInput.value; 
                check.checked = false;
                tr.classList.remove("completed");
                await updateDoc(taskRef, { dueDate: editInput.value, completed: false });
            } else {
                dateCell.textContent = formatDate(new Date(`${dateCell.dataset.rawDate}T23:59:00`));
            }
        }

        editInput.addEventListener("change", saveDate);
        editInput.addEventListener("blur", saveDate);
    });

    // Edit course
    courseCell.addEventListener("click", function () {
        if (courseCell.querySelector("select")) return;
        const editSelect = courseItems.cloneNode(true);
        editSelect.removeAttribute("id");
        editSelect.value = courseCell.textContent; 

        courseCell.textContent = "";
        courseCell.appendChild(editSelect);
        editSelect.focus();

        async function saveCourse() {
            if (editSelect.value) {
                courseCell.textContent = editSelect.value;
                check.checked = false;
                tr.classList.remove("completed");
                await updateDoc(taskRef, { course: editSelect.value, completed: false });
            } else {
                courseCell.textContent = taskData.course;
            }
        }

        editSelect.addEventListener("change", saveCourse);
        editSelect.addEventListener("blur", saveCourse);
    });
}

function formatDate(d) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: '2-digit',
        year: 'numeric'
    }).format(d); 
}

function calculateDate(d) {
    const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const dUTC = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

    const msPerDay = 1000 * 60 * 60 * 24;
    const daysRemain = Math.round((dUTC - todayUTC) / msPerDay);

    let label = Math.abs(daysRemain); 
    label += Math.abs(daysRemain) === 1 ? " day" : " days";
    label += daysRemain >= 0 ? " left" : " overdue"; 

    return label; 
}

function sortDate() {
    let change = true; 
    while (change) {
        change = false;
        const rows = taskList.rows;
        for (let i = 1; i < (rows.length - 1); i++) {
            const a = rows[i].getElementsByTagName("TD")[3];
            const b = rows[i + 1].getElementsByTagName("TD")[3];

            const timeA = Date.parse(a.textContent.trim());
            const timeB = Date.parse(b.textContent.trim());

            const aValid = !Number.isNaN(timeA);
            const bValid = !Number.isNaN(timeB);

            const shouldSwap = (aValid && bValid && timeA > timeB) || (!aValid && bValid);
            
            if (shouldSwap) {
                rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
                change = true; 
            }
        }
    }
}

// Optional Logout handler
if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        await signOut(auth);
    window.location.href = "login.html";
});
}
// Expose functions to global scope in case index.html uses onclick="addItem()" or onclick="sortDate()"
window.addItem = addItem;
window.sortDate = sortDate;