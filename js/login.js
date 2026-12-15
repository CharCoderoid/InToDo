import {auth} from "./config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";


const submit = document.getElementById("submitBtn");
const errorMsg = document.getElementById("error");
submit.addEventListener("click", function(event) {
    event.preventDefault();
    errorMsg.textContent = ""; 
    const email = document.getElementById("email").value;
    const pwd = document.getElementById("pwd").value;

signInWithEmailAndPassword(auth, email, pwd)
  .then((userCredential) => {
    // Signed in 
    const user = userCredential.user;
    window.location.href = "index.html";
    // ...
  })
  .catch((error) => {
    const errorCode = error.code;
    const errorMessage = error.message;
    if (errorMessage == "Firebase: Error (auth/invalid-credential).")
        errorMsg.textContent = "Incorrect email or password. Please try again";
    else if (errorMessage == "Firebase: Error (auth/too-many-requests)."){
        errorMsg.textContent = "Too many failed attempts. Please try again later.";
    }
    else if (errorMessage == "Firebase: Error (auth/invalid-email)."){
        errorMsg.textContent = "Please enter a valid email address";
    }
    else{
        errorMsg.textContent = "Login failed: " + errorMessage;  
    }
  });

})

