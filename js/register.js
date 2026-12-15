import {auth} from "./config.js";
import { validatePassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const signUp = document.getElementById("signup")
const submit = document.getElementById("submitBtn");
const errorMsg = document.getElementById("error");
signUp.addEventListener("submit", async(e) => {
    e.preventDefault();
    errorMsg.textContent = ""; 
    const email = document.getElementById("email").value;
    const pwd = document.getElementById("pwd").value;
    const confirmPwd = document.getElementById("confirm-pwd").value;
    if (pwd !== confirmPwd){
        errorMsg.textContent = "Passwords do not match"; 
        return; 
    }
    
    const status = await validatePassword(auth, pwd);
    if (!status.isValid){
        errorMsg.textContent = pwdError(status);
        return; 
    }

    createUserWithEmailAndPassword(auth, email, pwd)
  .then((userCredential) => {
    // Signed up 
    const user = userCredential.user;
    window.location.href = "index.html";
    // ...
  })
  .catch((error) => {
    const errorCode = error.code;
    const errorMessage = error.message;
    if (errorCode == "auth/email-already-in-use")
        errorMsg.textContent = "There is already an account with this email";
    else if (errorCode == "auth/missing-password")
        errorMsg.textContent = "Please enter a password";
    else if (errorCode == "auth/invalid-email")
        errorMsg.textContent = "Invalid Email. Please try again";
    else errorMsg.textContent = "Failed to create account. Please try again";
    // ..
  })
});

function pwdError(status){
    const missing = [];
    const policy = status.passwordPolicy.customStrengthOptions;

    if (status.meetsMinPasswordLength == false){
        missing.push(`at least ${policy.minPasswordLength} characters`);
    }
    if (status.containsUppercaseLetter == false){
        missing.push(`an uppercase letter`);
    }
    if (status.containsLowercaseLetter == false){
        missing.push(`an lowercase letter`);
    }
    if (status.containsNumericCharacter == false){
        missing.push(`a number`);
    }
    if (status.containsNonAlphanumericCharacter == false){
        missing.push(`a special character i.e $, %, & etc`);
    }

    return `Password must include: ${missing.join(", ")}`;
}
