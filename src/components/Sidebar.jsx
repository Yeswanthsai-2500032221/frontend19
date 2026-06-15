function Sidebar({ activePage, setActivePage, handleLogout }) {
  const fullname = localStorage.getItem("fullname") || "User";
  const roleVal = localStorage.getItem("role");
  const role = roleVal ? parseInt(roleVal) : 1;

  const getRoleName = () => {
    if (role === 3) return "Admin";
    if (role === 2) return "Dentist";
    return "Patient";
  };

  return (
    <div className="sidebar">
      <h1 className="logo" style={{ fontSize: "1.1rem" }}>
        <span className="logo-icon">P</span>
        PEARLWHITE DENTAL
      </h1>

      <div className="user-badge">
        <div className="user-badge-name">{fullname}</div>
        <div className="user-badge-role">{getRoleName()}</div>
      </div>

      <ul className="sidebar-menu">
        <li
          className={activePage === "dashboard" ? "active" : ""}
          onClick={() => setActivePage("dashboard")}
        >
          Dashboard
        </li>

        <li
          className={activePage === "dentists" ? "active" : ""}
          onClick={() => setActivePage("dentists")}
        >
          Dentists
        </li>

        {role === 1 && (
          <li
            className={activePage === "book" ? "active" : ""}
            onClick={() => setActivePage("book")}
          >
            Book Appointment
          </li>
        )}

        <li
          className={activePage === "appointments" ? "active" : ""}
          onClick={() => setActivePage("appointments")}
        >
          {role === 1 ? "My Appointments" : "All Bookings"}
        </li>

        {(role === 1 || role === 2) && (
          <li
            className={activePage === "notes" ? "active" : ""}
            onClick={() => setActivePage("notes")}
          >
            Clinical Notes
          </li>
        )}

        {role === 3 && (
          <li
            className={activePage === "manage-doctors" ? "active" : ""}
            onClick={() => setActivePage("manage-doctors")}
          >
            Manage Doctors
          </li>
        )}

        <li className="logout-btn" onClick={handleLogout}>
          Logout
        </li>
      </ul>
    </div>
  );
}

export default Sidebar;