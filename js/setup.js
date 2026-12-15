import { auth, db } from "./config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const setupForm = document.getElementById("setup");
let currUser = null;

onAuthStateChanged(auth, (user) => {
    if (user) currUser = user; 
    else window.location.href = "register.html";
});

setupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currUser) return;

    const fname = document.getElementById("fname").value.trim();
    const lname = document.getElementById("lname").value.trim();
    const courses = document.getElementById("course").value;

    const courseList = courses.split(",").map(item=> item.trim()).filter(item => item !== "");

    try {
        await setDoc(doc(db, "users", currUser.uid), {
            firstName: fname,
            lastName: lname,
            email: currUser.email,
            courses: courseList, 
            setupComplete: true
        });

        window.location.href = "index.html";
    } catch (error) {
        console.error("Error saving profile:", error);
    }
}); 