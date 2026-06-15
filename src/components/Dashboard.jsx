import { useState, useEffect } from "react";

function Dashboard() {

  const [stats, setStats] = useState({
    appointmentsCount: 0,
    slotsCount: 0,
    dentistsCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [allSlots, setAllSlots] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [logsCurrentPage, setLogsCurrentPage] = useState(1);
  const logsPerPage = 5;
  const [dentists, setDentists] = useState([]);
  const [profile, setProfile] = useState(null);
  const [newSlot, setNewSlot] = useState({
    providerName: "",
    slotDate: "",
    startTime: "",
    endTime: "",
    maxCapacity: 5
  });

  const roleVal = localStorage.getItem("role");
  const role = roleVal ? parseInt(roleVal) : 1;
  const token = localStorage.getItem("token");

  const fetchData = async () => {
    try {
      const slotsResponse = await fetch("http://localhost:8000/appointmentservice/slots");
      const slotsData = await slotsResponse.json();

      let currentProfile = null;
      if (token) {
        try {
          const profileResponse = await fetch("http://localhost:8000/authservice/profile", {
            headers: { Token: token }
          });
          const profileData = await profileResponse.json();
          if (profileData && profileData.success) {
            setProfile(profileData);
            currentProfile = profileData;
            // Pre-fill dentist name in newSlot if the logged-in user is a Dentist
            if (role === 2) {
              setNewSlot(prev => ({ ...prev, providerName: profileData.fullname }));
            }
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
        }
      }

      let displaySlots = Array.isArray(slotsData) ? slotsData : [];
      if (role === 2 && currentProfile) {
        const cleanName = currentProfile.fullname.toLowerCase().replace("(dentist)", "").replace(/\./g, "").trim();
        displaySlots = displaySlots.filter(slot => {
          const cleanProvider = slot.providerName.toLowerCase().replace(/\./g, "").trim();
          return cleanProvider.includes(cleanName) || cleanName.includes(cleanProvider);
        });
      }
      setAllSlots(displaySlots);
      const slotsCount = displaySlots.length;

      let dentistsCount = 0;
      if (token) {
        const dentistsResponse = await fetch("http://localhost:8000/authservice/getallusers/0/100", {
          headers: { Token: token }
        });
        const dentistsData = await dentistsResponse.json();
        const usersList = Array.isArray(dentistsData?.content) 
          ? dentistsData.content 
          : (Array.isArray(dentistsData) ? dentistsData : []);
        const dentistsList = usersList.filter(u => u.role === 2);
        const activeDentists = dentistsList.filter(u => u.status === 1);
        setDentists(activeDentists);
        dentistsCount = dentistsList.length;
      }

      let appointmentsCount = 0;
      if (token) {
        const apptResponse = await fetch("http://localhost:8000/appointmentservice/history", {
          headers: { "Token": token }
        });
        const apptData = await apptResponse.json();
        appointmentsCount = Array.isArray(apptData) ? apptData.length : 0;
      }

      if (role === 3 && token) {
        try {
          const logsResponse = await fetch("http://localhost:8000/auditservice/", {
            headers: { Token: token }
          });
          const logsData = await logsResponse.json();
          setAuditLogs(logsData.logs || []);
        } catch (err) {
          console.error("Error fetching audit logs:", err);
        }
      }

      setStats({
        appointmentsCount,
        slotsCount,
        dentistsCount
      });
      setLoading(false);
    } catch (error) {
      console.error("Error fetching stats:", error);
      setLoading(false);
    }
  };

  const handleToggleStatus = async (newStatus) => {
    if (!profile) return;
    let reason = "";
    if (newStatus === 0) {
      reason = window.prompt("Please enter the reason for your unavailability (will be sent to Admin):");
      if (reason === null) return; // Cancelled
      if (!reason.trim()) {
        alert("A reason is required to mark yourself as unavailable!");
        return;
      }
    }

    try {
      const response = await fetch(`http://localhost:8000/authservice/updateuser/${profile.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Token: token
        },
        body: JSON.stringify({
          fullname: profile.fullname,
          email: profile.email,
          phone: profile.phone,
          password: "", // Handled securely by the backend
          role: profile.role,
          status: newStatus
        })
      });
      const data = await response.json();
      
      if (response.ok) {
        // Log status change to auditservice
        try {
          const logDetails = newStatus === 0 
            ? `Doctor ${profile.fullname} marked themselves as INACTIVE. Reason: ${reason}`
            : `Doctor ${profile.fullname} marked themselves as ACTIVE.`;
            
          await fetch("http://localhost:8000/auditservice/", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Token: token
            },
            body: JSON.stringify({
              action: "DOCTOR_STATUS_CHANGE",
              details: logDetails
            })
          });
        } catch (auditErr) {
          console.error("Error logging status change:", auditErr);
        }

        alert(data.message || "Status updated successfully!");
        fetchData();
      } else {
        alert(data.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status");
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddSlot = async (e) => {
    if (e) e.preventDefault();
    if (role === 2 && profile && profile.status === 0) {
      alert("You cannot create slots while your status is set to Inactive. Please set your status to Active first.");
      return;
    }
    if (!newSlot.providerName || !newSlot.slotDate || !newSlot.startTime || !newSlot.endTime) {
      alert("Please fill all details");
      return;
    }

    // 1. Validate time format (HH:MM AM/PM) and minutes (00-59)
    const timeRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)$/i;
    if (!timeRegex.test(newSlot.startTime.trim())) {
      alert("Invalid Start Time format. Please use a valid time format like '10:00 AM' or '02:30 PM'.");
      return;
    }
    if (!timeRegex.test(newSlot.endTime.trim())) {
      alert("Invalid End Time format. Please use a valid time format like '11:00 AM' or '03:30 PM'.");
      return;
    }

    const parseTimeToMinutes = (timeStr) => {
      const match = timeStr.trim().match(/^(0?[1-9]|1[0-2]):([0-5][0-9])\s*(AM|PM)$/i);
      if (!match) return null;
      let hours = parseInt(match[1]);
      const minutes = parseInt(match[2]);
      const ampm = match[3].toUpperCase();
      
      if (ampm === "PM" && hours !== 12) {
        hours += 12;
      } else if (ampm === "AM" && hours === 12) {
        hours = 0;
      }
      return hours * 60 + minutes;
    };

    const newStartMin = parseTimeToMinutes(newSlot.startTime);
    const newEndMin = parseTimeToMinutes(newSlot.endTime);

    if (newStartMin === null || newEndMin === null) {
      alert("Error parsing start or end time.");
      return;
    }

    if (newEndMin <= newStartMin) {
      alert("End Time must be after Start Time!");
      return;
    }

    // 2. Prevent overlapping slots for the same doctor and date
    try {
      const slotsResponse = await fetch("http://localhost:8000/appointmentservice/slots");
      const existingSlots = await slotsResponse.json();
      
      const cleanNewProvider = newSlot.providerName.toLowerCase().replace(/\./g, "").trim();
      
      const overlappingSlot = (existingSlots || []).find(slot => {
        const cleanExistingProvider = slot.providerName.toLowerCase().replace(/\./g, "").trim();
        if (cleanExistingProvider !== cleanNewProvider || slot.slotDate !== newSlot.slotDate) {
          return false;
        }
        
        const existStartMin = parseTimeToMinutes(slot.startTime);
        const existEndMin = parseTimeToMinutes(slot.endTime);
        
        if (existStartMin === null || existEndMin === null) return false;
        
        // Overlap formula: StartA < EndB && StartB < EndA
        return newStartMin < existEndMin && existStartMin < newEndMin;
      });

      if (overlappingSlot) {
        alert(`This slot overlaps with an existing slot for this dentist (${overlappingSlot.startTime} - ${overlappingSlot.endTime})!`);
        return;
      }
    } catch (err) {
      console.error("Error checking for overlapping slots:", err);
    }

    try {
      const response = await fetch("http://localhost:8000/appointmentservice/slots", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Token": token
        },
        body: JSON.stringify({ ...newSlot, available: true })
      });
      const data = await response.json();
      if (data && data.id) {
        alert("Slot added successfully!");
        setNewSlot({ providerName: "", slotDate: "", startTime: "", endTime: "", maxCapacity: 5 });
        fetchData();
      } else {
        alert("Failed to add slot");
      }
    } catch (error) {
      console.error("Error adding slot:", error);
    }
  };

  const handleDeleteSlot = async (id) => {
    if (!window.confirm("Are you sure you want to delete this slot?")) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/appointmentservice/slots/${id}`, {
        method: "DELETE",
        headers: {
          "Token": token
        }
      });
      const data = await response.json();
      if (data.success) {
        alert("Slot deleted successfully!");
        fetchData();
      } else {
        alert(data.message || "Failed to delete slot");
      }
    } catch (error) {
      console.error("Error deleting slot:", error);
    }
  };

  const totalLogPages = Math.ceil(auditLogs.length / logsPerPage);
  const activeLogPage = Math.max(1, Math.min(logsCurrentPage, totalLogPages || 1));
  const indexOfLastLog = activeLogPage * logsPerPage;
  const indexOfFirstLog = indexOfLastLog - logsPerPage;
  const currentLogs = auditLogs.slice(indexOfFirstLog, indexOfLastLog);

  const fullname = localStorage.getItem("fullname") || "User";

  return (

    <div>

      <h1 className="page-title">
        Dental Appointment Dashboard
      </h1>

      <p className="page-subtitle">
        Welcome back, {fullname}!
      </p>

      {role === 2 && profile && (
        <div className="welcome-card" style={{ marginBottom: "24px", background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <h3 style={{ margin: "0 0 8px 0", color: "#fff" }}>Manage My Clinic Status</h3>
          <p style={{ margin: "0 0 16px 0", color: "rgba(255,255,255,0.7)", fontSize: "14px" }}>
            Toggle your active status to control your availability to patients for new consultation bookings.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "15px", fontWeight: "600" }}>Current Status:</span>
            <span className={`badge ${profile.status === 1 ? "badge-success" : "badge-pending"}`}>
              {profile.status === 1 ? "Active" : "Inactive"}
            </span>
            <select
              value={profile.status}
              onChange={(e) => handleToggleStatus(parseInt(e.target.value))}
              style={{
                padding: "8px 12px",
                borderRadius: "6px",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "#0f172a",
                color: "#fff",
                fontSize: "14px",
                cursor: "pointer"
              }}
            >
              <option value={1}>Active</option>
              <option value={0}>Inactive</option>
            </select>
          </div>
        </div>
      )}

      <div className="welcome-card" style={{ marginBottom: "24px" }}>

        <h2>
          Welcome to PEARLWHITE DENTAL HOSPITAL
        </h2>

        <p>
          Book appointments with experienced
          dental specialists easily. Track your consultation history and manage schedules instantly.
        </p>

      </div>

      <div className="stats-grid" style={{ marginBottom: "32px" }}>

        <div className="stat-card">
          <h2>{stats.appointmentsCount}</h2>
          <p>{role === 1 ? "My Appointments" : "Total Bookings"}</p>
        </div>

        <div className="stat-card">
          <h2>{stats.dentistsCount}</h2>
          <p>Expert Dentists</p>
        </div>

        <div className="stat-card">
          <h2>{stats.slotsCount}</h2>
          <p>Available Slots</p>
        </div>

      </div>

      {/* Our Expert Dentists list */}
      <div style={{ marginBottom: "32px" }}>
        <h3 style={{ margin: "0 0 16px 0", fontSize: "18px", fontWeight: "600", color: "#0f172a" }}>Our Expert Dentists</h3>
        {dentists.length === 0 ? (
          <div className="empty-state" style={{ padding: "20px" }}>No active dentists registered.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "16px" }}>
            {dentists.map((d) => (
              <div key={d.id} style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                padding: "16px",
                boxShadow: "var(--shadow-sm)",
                display: "flex",
                flexDirection: "column",
                gap: "4px"
              }}>
                <h4 style={{ margin: 0, fontSize: "15px", fontWeight: "600", color: "#0f172a" }}>{d.fullname}</h4>
                <span style={{ fontSize: "13px", color: "var(--primary)", fontWeight: "500" }}>
                  {d.specialization || "General Dentist"}
                </span>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  5+ Years Experience
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {(role === 2 || role === 3) && (
        <div className="manage-slots-section">
          <h2 className="page-title">Manage Availability Slots</h2>
          
          {role === 2 && profile && profile.status === 0 && (
            <div style={{
              padding: "14px 18px",
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#ef4444",
              borderRadius: "var(--radius-sm)",
              marginBottom: "24px",
              fontSize: "14px",
              fontWeight: "600",
              maxWidth: "600px",
              boxSizing: "border-box"
            }}>
              ⚠️ You are currently marked as Inactive. Toggle your status to Active to create slots.
            </div>
          )}

          <form className="appointment-form" onSubmit={handleAddSlot} style={{ marginBottom: "32px", maxWidth: "600px" }}>
            <h3 style={{ margin: "0 0 16px 0" }}>Create New Time Slot</h3>
            
            <div className="form-group">
              <label>Dentist Name</label>
              {role === 2 ? (
                <input 
                  type="text" 
                  value={newSlot.providerName}
                  readOnly
                  disabled
                  style={{ background: "rgba(255,255,255,0.05)", cursor: "not-allowed" }}
                />
              ) : (
                <select 
                  value={newSlot.providerName}
                  onChange={(e) => setNewSlot({ ...newSlot, providerName: e.target.value })}
                  required
                >
                  <option value="">Select Dentist</option>
                  {dentists.map(d => (
                    <option key={d.id} value={d.fullname}>{d.fullname}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group">
              <label>Date</label>
              <input 
                type="date" 
                value={newSlot.slotDate} 
                onChange={(e) => setNewSlot({ ...newSlot, slotDate: e.target.value })}
                min={new Date().toLocaleDateString('en-CA')}
                disabled={role === 2 && profile && profile.status === 0}
                required
              />
            </div>

            <div className="form-group">
              <label>Start Time (e.g., 10:00 AM)</label>
              <input 
                type="text" 
                placeholder="10:00 AM"
                value={newSlot.startTime} 
                onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                disabled={role === 2 && profile && profile.status === 0}
                required
              />
            </div>

            <div className="form-group">
              <label>End Time (e.g., 11:00 AM)</label>
              <input 
                type="text" 
                placeholder="11:00 AM"
                value={newSlot.endTime} 
                onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                disabled={role === 2 && profile && profile.status === 0}
                required
              />
            </div>

            <div className="form-group">
              <label>Maximum Patient Capacity</label>
              <input 
                type="number" 
                min={1}
                value={newSlot.maxCapacity || 5} 
                onChange={(e) => setNewSlot({ ...newSlot, maxCapacity: parseInt(e.target.value) || 5 })}
                disabled={role === 2 && profile && profile.status === 0}
                required
              />
            </div>

            <button 
              type="submit" 
              disabled={role === 2 && profile && profile.status === 0}
              style={{
                opacity: (role === 2 && profile && profile.status === 0) ? 0.5 : 1,
                cursor: (role === 2 && profile && profile.status === 0) ? "not-allowed" : "pointer"
              }}
            >
              Create Slot
            </button>
          </form>

          <h3 style={{ margin: "24px 0 16px 0" }}>All Configured Slots</h3>
          {allSlots.length === 0 ? (
            <div className="empty-state">No slots created yet.</div>
          ) : (
            <div className="table-container">
              <table className="appointment-table">
                <thead>
                  <tr>
                    <th>Dentist</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Bookings / Capacity</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {allSlots.map((slot) => (
                    <tr key={slot.id}>
                      <td>{slot.providerName}</td>
                      <td>{slot.slotDate}</td>
                      <td>{slot.startTime} - {slot.endTime}</td>
                      <td>{slot.bookedCount} / {slot.maxCapacity}</td>
                      <td>
                        <span className={`badge ${slot.available ? "badge-success" : "badge-pending"}`}>
                          {slot.available ? "Available" : "Booked"}
                        </span>
                      </td>
                      <td>
                        <button className="delete-btn" onClick={() => handleDeleteSlot(slot.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {role === 3 && (
        <div className="manage-slots-section" style={{ marginTop: "40px" }}>
          <h2 className="page-title">Doctor Activity & Status Logs</h2>
          <p className="page-subtitle" style={{ marginBottom: "20px" }}>View status changes, reasons for unavailability, and patient booking logs</p>
          
          {auditLogs.length === 0 ? (
            <div className="empty-state">No activity logs recorded yet.</div>
          ) : (
            <>
              <div className="table-container">
                <table className="appointment-table">
                  <thead>
                    <tr>
                      <th style={{ width: "200px" }}>Timestamp</th>
                      <th style={{ width: "200px" }}>Action</th>
                      <th>Activity Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentLogs.map((log) => (
                      <tr key={log._id}>
                        <td>{new Date(log.timestamp).toLocaleString()}</td>
                        <td>
                          <span className={`badge ${log.action === "DOCTOR_STATUS_CHANGE" ? "badge-pending" : "badge-success"}`}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ textAlign: "left" }}>{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {auditLogs.length > logsPerPage && (
                <div className="pagination-container">
                  <button 
                    className="pagination-btn" 
                    onClick={() => setLogsCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={activeLogPage === 1}
                  >
                    &laquo; Prev
                  </button>
                  {Array.from({ length: totalLogPages }, (_, index) => {
                    const pageNum = index + 1;
                    return (
                      <button
                        key={pageNum}
                        className={`pagination-btn ${activeLogPage === pageNum ? "active" : ""}`}
                        onClick={() => setLogsCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button 
                    className="pagination-btn" 
                    onClick={() => setLogsCurrentPage(prev => Math.min(prev + 1, totalLogPages))}
                    disabled={activeLogPage === totalLogPages}
                  >
                    Next &raquo;
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

    </div>
  );
}

export default Dashboard;