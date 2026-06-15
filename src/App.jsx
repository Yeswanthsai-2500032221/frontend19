import { useState } from "react";
import "./App.css";

import Login from "./components/Login";
import Signup from "./components/Signup";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import Dentists from "./components/Dentists";
import BookAppointment from "./components/BookAppointment";
import MyAppointments from "./components/MyAppointments";
import Notes from "./components/Notes";
import ManageDoctors from "./components/ManageDoctors";

function App() {

  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("token"));

  const [showSignup, setShowSignup] = useState(false);

  const [activePage, setActivePage] = useState("dashboard");

  const roleVal = localStorage.getItem("role");
  const role = roleVal ? parseInt(roleVal) : 1;

  const handleLogout = () => {

    localStorage.clear();

    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {

    return (
      <>
        {showSignup ? (
          <Signup setShowSignup={setShowSignup} />
        ) : (
          <Login
            setIsLoggedIn={setIsLoggedIn}
            setShowSignup={setShowSignup}
          />
        )}
      </>
    );
  }

  return (

    <div className="app-container">

      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        handleLogout={handleLogout}
      />

      <div className="main-content">

        {activePage === "dashboard" && <Dashboard />}

        {activePage === "dentists" && <Dentists />}

        {activePage === "book" && <BookAppointment />}

        {activePage === "appointments" && <MyAppointments />}

        {activePage === "notes" && (role === 1 || role === 2) && <Notes />}

        {activePage === "manage-doctors" && <ManageDoctors />}

      </div>

    </div>
  );
}

export default App;