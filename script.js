const inputItem = document.getElementById("input-box");
const dateItem = document.getElementById("date-box");
const courseItems = document.getElementById("course");
const taskList = document.getElementById("task-list"); 
const now = document.getElementById("today");
const today = new Date(); 
now.textContent = formatDate(today);

function addItem(){
    const input = inputItem.value.trim();
    const course = courseItems.value;
    const dueDate = dateItem.value;

    
    if (!input || !dueDate){
        alert("Please fill out the task");
        return;
    }
    
    const dateObj = new Date(`${dueDate}T23:59:00`);
    const formatDue = formatDate(dateObj); 
    const tr = document.createElement("tr");

    const daysLeft = calculateDate(dateObj);
    tr.innerHTML = ` 
        <td><input type="checkbox" class="checkbox"></td>
        <td class="task" id="task">${input}</td> 
        <td class="course" id="course">${course}</td> 
        <td class="date" id="date">${formatDue}</td> 
        <td class="timeCount" id="timeCount">${daysLeft}</td>
        <td class="deleteBtn" id="deleteBtn">&#9003;</td>
    `

    taskList.appendChild(tr);
    inputItem.value = ""; 
    dateItem.value = ""; 
    
    //Checkbox on the done column 
    const check = tr.querySelector(".checkbox"); 

    check.addEventListener("click", function () {
        tr.classList.toggle("completed", check.checked); 
    });

    //Delete button
    const del = tr.querySelector(".deleteBtn");
     del.addEventListener("click", function () {
        if (confirm("Are you sure you want to delete this task?")) tr.remove(); 
     })

    //Editing task from the table
     const editTask = tr.querySelector(".task");
     const taskSpan = tr.querySelector("#task");
     editTask.addEventListener("click", function () {
        const updateTask = document.createElement("input"); 
        updateTask.type = "text";
        updateTask.value = taskSpan.textContent; 

        taskSpan.replaceWith(updateTask);
        updateTask.focus(); 

        function saveTask() {
            const updated = updateTask.value.trim(); 
            if (updated !== ""){
                taskSpan.textContent = updated;
                check.checked = false;
                tr.classList.remove("completed"); 
            }

            updateTask.replaceWith(taskSpan); 
        }

        updateTask.addEventListener("blur", saveTask);
        updateTask.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
                saveTask(); 
            }
        });
    });

    //Editing date from the table
    const editDate = tr.querySelector(".date");
    const dateSpan = tr.querySelector("#date");
    const dateLeft = tr.querySelector("#timeCount");
    editDate.addEventListener("click", function () {
        const editInput = document.createElement("input");
        editInput.type = "date"; 
        editInput.value = dateSpan.dataset.rawDate;
        
        dateSpan.replaceWith(editInput); 
        editInput.focus();

        function saveDate() {
            if (editInput.value) {
                const newDateObj = new Date(`${editInput.value}T23:59:00`);
                dateSpan.textContent = formatDate(newDateObj); 
                dateLeft.textContent = calculateDate(newDateObj);
                dateSpan.dataset.rawDate = editInput.value; 
                check.checked = false;
                tr.classList.remove("completed"); 
            }
            editInput.replaceWith(dateSpan); 

        }

        editInput.addEventListener("change", saveDate);
        editInput.addEventListener("blur", saveDate);
    });

    //Editing course from the table 
    const courseSpan = tr.querySelector(".course");
    courseSpan.addEventListener("click", function () {
        const editSelect = courseItems.cloneNode(true);
        editSelect.removeAttribute("id"); // Avoid duplicate IDs on the page
        editSelect.value = courseSpan.textContent; 

        courseSpan.replaceWith(editSelect);
        editSelect.focus();

        function saveCourse() {
            if (editSelect.value) {
                courseSpan.textContent = editSelect.value;
                check.checked = false;
                tr.classList.remove("completed"); 
            }
            editSelect.replaceWith(courseSpan); 
        }

        editSelect.addEventListener("change", saveCourse);
        editSelect.addEventListener("blur", saveCourse);
    });
}

function formatDate(d){
    const formattedDate = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: '2-digit',
        year: 'numeric'
    }).format(d); 

    return formattedDate; 
}

//Assumes there is a due date input 
function calculateDate(d){
    const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const dUTC = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

    const msPerDay = 1000 * 60 * 60 * 24;
    const daysRemain = Math.round((dUTC - todayUTC) / msPerDay);

    let label = Math.abs(daysRemain); 

    label += Math.abs(daysRemain) === 1 ? " day" : " days";
    label += daysRemain >= 0 ? " left" : " overdue"; 

    return label; 
}

//Sorting 
function sortDate(){
    let i = 0;
    let change = true; 
    let shouldSwap = true; 
    while (change){
        change = false;
        rows = taskList.rows;
        for (i = 1; i < (rows.length -1); i++){
            shouldSwap = false; 
            a = rows[i].getElementsByTagName("TD")[3];
            b = rows[i+1].getElementsByTagName("TD")[3];

            const timeA = Date.parse(a.textContent.trim());
            const timeB = Date.parse(b.textContent.trim())

            const aValid = !Number.isNaN(timeA);
            const bValid = !Number.isNaN(timeB);

            shouldSwap = (aValid && bValid && timeA > timeB) || (!aValid && bValid);
            
            if (shouldSwap){
                rows[i].parentNode.insertBefore(rows[i+1], rows[i]);
                change = true; 
            }
        }
    }
}