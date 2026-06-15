import { useState, useEffect } from "react";

function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const roleVal = localStorage.getItem("role");
  const role = roleVal ? parseInt(roleVal) : 1;
  const token = localStorage.getItem("token");
  const myName = localStorage.getItem("fullname") || "User";

  const fetchAppointments = async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/appointmentservice/history", {
        headers: {
          "Token": token,
        },
      });
      const data = await response.json();
      setAppointments(Array.isArray(data) ? data : []);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleApprove = async (app) => {
    try {
      const response = await fetch(`http://localhost:8000/appointmentservice/approve/${app.id}`, {
        method: "PUT",
        headers: {
          "Token": token,
        },
      });
      const data = await response.json();
      if (data.success) {
        alert("Appointment approved successfully!");
        
        // Log Audit Log in MongoDB
        await fetch("http://localhost:8000/auditservice/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Token": token
          },
          body: JSON.stringify({
            action: "APPROVE_APPOINTMENT",
            details: `Doctor ${app.providerName} approved appointment for Patient ${app.patientName || "Patient"} scheduled on ${app.slotDate} (${app.startTime} - ${app.endTime})`
          })
        });

        fetchAppointments();
      } else {
        alert(data.message || "Failed to approve appointment");
      }
    } catch (error) {
      console.error("Error approving appointment:", error);
      alert("Failed to approve appointment");
    }
  };

  const handleCancel = async (app) => {
    let reason = "";
    if (role === 2 || role === 3) {
      // Dentist/Admin cancellation requires a reason
      reason = window.prompt("Please enter the reason for rejecting/cancelling this appointment:");
      if (reason === null) return; // Cancelled prompt
      if (!reason.trim()) {
        alert("A cancellation reason is required!");
        return;
      }
    } else {
      if (!window.confirm("Are you sure you want to cancel this appointment?")) {
        return;
      }
    }

    try {
      const response = await fetch(`http://localhost:8000/appointmentservice/cancel/${app.id}`, {
        method: "DELETE",
        headers: {
          "Token": token,
        },
      });
      const data = await response.json();
      if (data.success) {
        alert("Appointment cancelled successfully!");

        // 1. Log Audit Log in MongoDB
        const actorName = role === 1 ? myName : app.providerName;
        const detailsText = role === 1 
          ? `Patient ${myName} cancelled appointment with ${app.providerName} on ${app.slotDate}`
          : `Doctor ${app.providerName} rejected appointment for Patient ${app.patientName} on ${app.slotDate}. Reason: ${reason}`;
        
        await fetch("http://localhost:8000/auditservice/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Token": token
          },
          body: JSON.stringify({
            action: "CANCEL_APPOINTMENT",
            details: detailsText
          })
        });

        // 2. If cancelled by Dentist/Admin, leave a Clinical Note in MongoDB for the Patient and Admin
        if (role === 2 || role === 3) {
          await fetch("http://localhost:8000/notesservice/", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Token": token
            },
            body: JSON.stringify({
              patientId: data.patientId,
              patientName: data.patientName,
              dentistName: data.dentistName,
              noteText: `Cancellation Note: Appointment on ${app.slotDate} (${app.startTime} - ${app.endTime}) was rejected/cancelled by the doctor. Reason: ${reason}`,
              date: app.slotDate
            })
          });
        }

        fetchAppointments();
      } else {
        alert(data.message || "Failed to cancel appointment");
      }
    } catch (error) {
      console.error("Error cancelling appointment:", error);
      alert("Failed to cancel appointment");
    }
  };

  const totalPages = Math.ceil(appointments.length / itemsPerPage);
  const activePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const indexOfLastApp = activePage * itemsPerPage;
  const indexOfFirstApp = indexOfLastApp - itemsPerPage;
  const currentAppointments = appointments.slice(indexOfFirstApp, indexOfLastApp);

  return (
    <div>
      <h1 className="page-title">
        {role === 1 ? "My Appointments" : "Manage Patient Bookings"}
      </h1>

      <p className="page-subtitle">
        {role === 1 
          ? "Track and manage your scheduled consultations" 
          : "Approve, reject, or manage schedule bookings for the hospital"}
      </p>

      {loading ? (
        <p>Loading appointments...</p>
      ) : appointments.length === 0 ? (
        <div className="empty-state">No appointments found.</div>
      ) : (
        <>
          <div className="table-container">
            <table className="appointment-table">
              <thead>
                {role === 1 ? (
                  <tr>
                    <th>Doctor</th>
                    <th>Appt Date</th>
                    <th>Booking Date</th>
                    <th>Time</th>
                    <th>Reason (Illness)</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                ) : (
                  <tr>
                    <th>Patient Details</th>
                    <th>Doctor</th>
                    <th>Appt Date</th>
                    <th>Time</th>
                    <th>Reason (Illness)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                )}
              </thead>

              <tbody>
                {currentAppointments.map((app) => (
                  <tr key={app.id}>
                    {role === 1 ? (
                      <>
                        <td>{app.providerName}</td>
                        <td>{app.slotDate}</td>
                        <td>{app.bookingDate}</td>
                        <td>{app.startTime} - {app.endTime}</td>
                        <td>{app.illness || "General Consultation"}</td>
                        <td>
                          <span className={`badge ${app.status === "APPROVED" ? "badge-success" : "badge-pending"}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          <button className="cancel-btn" onClick={() => handleCancel(app)}>
                            Cancel Booking
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td style={{ textAlign: "left" }}>
                          <div style={{ fontWeight: "bold" }}>{app.patientName}</div>
                          <div style={{ fontSize: "11px", opacity: 0.8 }}>📞 {app.patientPhone}</div>
                          <div style={{ fontSize: "11px", opacity: 0.8 }}>✉️ {app.patientEmail}</div>
                        </td>
                        <td>{app.providerName}</td>
                        <td>{app.slotDate}</td>
                        <td>{app.startTime} - {app.endTime}</td>
                        <td>{app.illness || "General Consultation"}</td>
                        <td>
                          <span className={`badge ${app.status === "APPROVED" ? "badge-success" : "badge-pending"}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                            {app.status === "PENDING" && (
                              <button 
                                onClick={() => handleApprove(app)}
                                style={{
                                  padding: "6px 12px",
                                  fontSize: "12px",
                                  background: "rgba(76, 175, 80, 0.2)",
                                  color: "#81c784",
                                  border: "1px solid rgba(76, 175, 80, 0.4)",
                                  borderRadius: "4px",
                                  cursor: "pointer"
                                }}
                              >
                                Approve
                              </button>
                            )}
                            <button 
                              className="delete-btn" 
                              onClick={() => handleCancel(app)}
                              style={{
                                padding: "6px 12px",
                                fontSize: "12px"
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {appointments.length > itemsPerPage && (
            <div className="pagination-container">
              <button 
                className="pagination-btn" 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={activePage === 1}
              >
                &laquo; Prev
              </button>
              {Array.from({ length: totalPages }, (_, index) => {
                const pageNum = index + 1;
                return (
                  <button
                    key={pageNum}
                    className={`pagination-btn ${activePage === pageNum ? "active" : ""}`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button 
                className="pagination-btn" 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={activePage === totalPages}
              >
                Next &raquo;
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MyAppointments;