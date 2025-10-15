import { useState } from "react"
import LoginContext from "./context"
import axios from "axios";

const ContextProvider = ({ children }) => {
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState(null)
  function login() {
    setLoggedIn(true);
  }
  function logout() {
    setLoggedIn(false);
  }

  async function fetchUser() {
    try{
      const { data } = await axios.get(
        process.env.REACT_APP_API_LINK + "/getUser",
        {
          withCredentials: true,
        }
      );
      setUser(data.user)
    }
    catch(error)
    {
      console.log(error)
    }

  }


  return (
    <LoginContext.Provider value={{ login, logout, loggedIn, fetchUser, user }} >
      {children}
    </LoginContext.Provider>
  )
}

export default ContextProvider