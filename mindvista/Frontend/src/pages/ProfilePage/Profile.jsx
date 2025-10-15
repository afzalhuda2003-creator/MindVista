import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { LuLogOut } from "react-icons/lu";
import styles from "./ProfilePage.module.css";
import LoginContext from "../../context/context";
import { updateUserProfile, uploadProfilePicture } from "../../firebase/firebase";
import axios from "axios";
import { IoArrowBack } from "react-icons/io5";

const ProfilePage = () => {
    const navigate = useNavigate();
    const { logout, loggedIn } = useContext(LoginContext);
    const { user,fetchUser } = useContext(LoginContext);
    const [loading,setLoading] = useState(false)
    
    

    console.log("us", user)

    const [formData, setFormData] = useState({
        name: user?.name || "",
        profilePic: user?.profilePic || "",
        bloodGroup: user?.bloodGroup || "",
        address: user?.address || ""
    });

    const logoutUser = async () => {
        try {
          const { data } = await axios.get(
            process.env.REACT_APP_API_LINK + "/logout",
            {
              withCredentials: true,
            }
          );
          console.log(data);
          if (data?.msg === "loggedout") {
            logout();
            navigate('/login')
          }
        } catch (error) {
          console.log("Err in logout");
        }
      };

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name,
                profilePic: user.profilePic,
                bloodGroup: user.bloodGroup,
                address: user.address,
            });
        }
    }, [user]);

    const handleChange = (e) => {
        const { name, value, files } = e.target;
        if (name === "profilePic" && files.length > 0) {
            const file = files[0];
            setFormData((prev) => ({ ...prev, profilePic: file }));
        }
        else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }
    };

    console.log("fo",formData)

    const handleUpdate = async () => {
        if (!formData.address || !formData.bloodGroup) {
            alert("Please fill out all required fields.");
            return;
        }

        try {
            setLoading(true)
            let profilePicUrl = formData.profilePic;

            // If profilePic is a File (from input), upload to Firebase Storage
          
            profilePicUrl = await uploadProfilePicture(formData.profilePic, user.id);
            console.log("Pu",profilePicUrl)
            

             
            await updateUserProfile({
                name: formData.name,
                profilePic: profilePicUrl,
                bloodGroup: formData.bloodGroup,
                address: formData.address,
            });

            fetchUser()

            alert("✅ Profile updated successfully!");
        } catch (error) {
            alert("❌ Failed to update profile: " + error.message);
        }
        finally{
            setLoading(false)
        }
    };


    return (
        <div className={`${styles.profileContainer} min-h-screen bg-gray-50`}>
            <header className="flex justify-between items-center p-6 bg-white shadow">
                <h2 className="text-2xl font-semibold text-gray-800">👤 My Profile</h2>
                <button
                    className="flex items-center gap-2 text-red-600 hover:text-red-800 transition"
                    onClick={logoutUser}
                >
                    <LuLogOut size={20} />
                    Logout
                </button>
            </header>

            <main className="p-6 max-w-4xl mx-auto bg-white shadow-md mt-8 rounded-xl">
                <div className="flex relative flex-col items-center gap-6">
                    <div className="absolute left-0">
                         <IoArrowBack size={25} onClick={()=>navigate("/")}  className="cursor-pointer"/>
                    </div>
                    <div className="relative">
                        {formData.profilePic ? (
                            <img
                                src={
                                    formData.profilePic instanceof File
                                        ? URL.createObjectURL(formData.profilePic)
                                        : formData.profilePic
                                }
                                alt="Profile"


                                className="w-36 h-36 rounded-full object-cover border-4 border-blue-500 shadow"
                            />
                        ) : (
                            <div className="w-36 h-36 bg-gray-300 rounded-full flex items-center justify-center text-gray-700 text-sm border-2 border-dashed">
                                No Image
                            </div>
                        )}
                        <input
                            type="file"
                            name="profilePic"
                            accept="image/*"
                            onChange={handleChange}
                            className="mt-2 block w-full text-sm text-gray-600"
                        />
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleUpdate();
                        }}
                        className="w-full grid grid-cols-1 sm:grid-cols-2 gap-6"
                    >
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Name
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        {/* <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                New Password
                            </label>
                            <input
                                type="password"
                                name="password"
                                placeholder="Enter new password"
                                value={formData.password}
                                onChange={handleChange}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            />
                        </div> */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Blood Group
                            </label>
                            <input
                                type="text"
                                name="bloodGroup"
                                placeholder="e.g., B+"
                                value={formData.bloodGroup}
                                onChange={handleChange}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Address
                            </label>
                            <input
                                type="text"
                                name="address"
                                placeholder="Your address"
                                value={formData.address}
                                onChange={handleChange}
                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>

                        <div className="sm:col-span-2 text-center mt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-8 rounded-lg transition"
                            >
                                {loading ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
};

export default ProfilePage;
