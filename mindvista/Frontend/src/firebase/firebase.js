// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { createClient } from '@supabase/supabase-js';
import { getAnalytics } from "firebase/analytics";
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  updatePassword,
} from "firebase/auth";
import axios from "axios";

import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
// console.log(firebaseConfig)
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

const provider = new GoogleAuthProvider();
const auth = getAuth();


const supabase = createClient(
  "https://iakfhxhrnbmpoarbdxlb.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlha2ZoeGhybmJtcG9hcmJkeGxiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDgwODk3MzcsImV4cCI6MjA2MzY2NTczN30.V1S3jiQG7pJpbSDKb2jf4NRNn20M_F_ymOqc6fQV6Bo"
);


async function LoginWithGoogle() {
  auth.languageCode = "it";

  try {
    const data = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(data);
    const token = credential.accessToken;
    console.log(credential);
    const user = data.user;
    console.log(user);
    //  //from here we will send data to backend to store the email
    // const info = getAdditionalUserInfo(data).isNewUser; //If this is true we will send the mail along with uid of firebase and uuid of chat
    //  // If this is false we will just user the access token...
      const headers = {
        token: "Bearer " + user.accessToken,
      };
      console.log(headers);

      const signup = await axios.post(
        process.env.REACT_APP_API_LINK + "/signupWithGoogle",
        {},
        { headers, withCredentials: true }
      );
  
    return true;
  } catch (error) {
    console.log(error.message);
    return false;
  }
}

async function LoginWithEmail(email, password) {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const credential = result.user;
    console.log(credential);
  } catch (error) {
    console.log(error.message);
    throw error; // Re-throw the error so it can be caught in the calling function
  }
}

async function SignupWithEmail(email, password) {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const user = result.user;
    const headers = {
      token: "Bearer " + user.accessToken,
    };
    console.log(headers);

    // One vulnerability here
    // If signup fails, you might want to handle it appropriately (e.g., show an error message to the user)
    await axios.post(
      process.env.REACT_APP_API_LINK + "/signup",
      {},
      {
        headers,
        withCredentials: true,
      }
    );
  } catch (error) {
    // Handle signup error (e.g., display an error message to the user)
    console.error(error);
    throw error; // Re-throw the error so it can be caught in the calling function
  }
}

 async function uploadProfilePicture(file, userId) {
  if (!file || !userId) throw new Error("File and userId are required");

  const filePath = `profilePictures/${userId}/${Date.now()}_${file.name}`;

  const { data, error } = await supabase.storage
    .from("profile-pictures") // your bucket name in Supabase
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type,
    });

  if (error) throw new Error("Image upload failed: " + error.message);

  const { data: publicUrlData } = supabase.storage
    .from("profile-pictures")
    .getPublicUrl(filePath);

  return publicUrlData?.publicUrl;
}

async function updateUserProfile({ name,profilePic,bloodGroup, address }) {
  try {
    console.log("dd",profilePic)
    const user = auth.currentUser;
    if (!user) throw new Error("No user is currently signed in.");

    const updates = {};

    // Only set photoURL if it's a string (i.e., URL), not a File
    if (typeof profilePic === "string") {
      updates.displayName = name || user.displayName;
      updates.photoURL = profilePic;
      await updateProfile(user, updates);
    } else if (name) {
      updates.displayName = name;
      await updateProfile(user, updates);
    }

    // if (password && password.length >= 6) {
    //   await updatePassword(user, password);
    // }

    // Step 2: Send extra fields to your backend
    const headers = {
      token: "Bearer " + user.accessToken,
    };

    const payload = {
      address,
      profilePic: typeof profilePic === "string" ? profilePic : "", // Optional: you can also skip it if invalid
      bloodGroup,
      name,
      uid: user.uid,
    };

    await axios.post(
      process.env.REACT_APP_API_LINK + "/updateProfileDetails",
      payload,
      { headers, withCredentials: true }
    );

    return true;
  } catch (error) {
    console.error("Profile update failed:", error.message);
    throw error;
  }
}


export { LoginWithGoogle, LoginWithEmail, SignupWithEmail,updateUserProfile,uploadProfilePicture};
