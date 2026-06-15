import { useState, useEffect } from "react";

function Notes() {
  const [notes, setNotes] = useState([]);
  const [patients, setPatients] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [loading, setLoading] = useState(true);
  const [newNote, setNewNote] = useState({
    patientId: "",
    patientName: "",
    noteText: "",
    date: "",
    dentistName: localStorage.getItem("fullname") || ""
  });
  const [editingNote, setEditingNote] = useState(null);

  const roleVal = localStorage.getItem("role");
  const role = roleVal ? parseInt(roleVal) : 1;
  const token = localStorage.getItem("token");

  const fetchNotes = async () => {
    if (!token) return;
    try {
      const response = await fetch("http://localhost:8000/notesservice/", {
        headers: { Token: token }
      });
      const data = await response.json();
      setNotes(data.notes || []);
    } catch (error) {
      console.error("Error fetching notes:", error);
    }
  };

  const fetchPatients = async () => {
    if (role === 1 || !token) return;
    try {
      if (role === 2) {
        // Dentist: load patients who booked this dentist
        const response = await fetch("http://localhost:8000/appointmentservice/history", {
          headers: { Token: token }
        });
        const appointmentsList = await response.json();
        const patientMap = {};
        if (Array.isArray(appointmentsList)) {
          appointmentsList.forEach(app => {
            if (app.patientId) {
              patientMap[app.patientId] = {
                id: app.patientId,
                fullname: app.patientName || `Patient #${app.patientId}`,
                email: app.patientEmail || ""
              };
            }
          });
        }
        setPatients(Object.values(patientMap));
      } else {
        // Admin: load all patients
        const response = await fetch("http://localhost:8000/authservice/getallusers/0/100", {
          headers: { Token: token }
        });
        const data = await response.json();
        // Spring Page structure contains content array or direct list
        const usersList = data.content || data || [];
        const patientsList = usersList.filter(u => u.role === 1);
        setPatients(patientsList);
      }
    } catch (error) {
      console.error("Error fetching patients:", error);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchNotes(), fetchPatients()]);
      setLoading(false);
    };
    init();
  }, []);

  const handlePatientChange = (patientId) => {
    const selected = patients.find(p => p.id === parseInt(patientId));
    if (selected) {
      setNewNote({
        ...newNote,
        patientId: selected.id,
        patientName: selected.fullname
      });
    } else {
      setNewNote({
        ...newNote,
        patientId: "",
        patientName: ""
      });
    }
  };

  const handleCreateNote = async (e) => {
    if (e) e.preventDefault();
    if (!newNote.patientId || !newNote.noteText || !newNote.date) {
      alert("Please fill in all details");
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/notesservice/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Token: token
        },
        body: JSON.stringify(newNote)
      });
      const data = await response.json();
      if (response.ok && data.code === 200) {
        alert("Clinical note created!");
        setNewNote({
          patientId: "",
          patientName: "",
          noteText: "",
          date: "",
          dentistName: localStorage.getItem("fullname") || ""
        });
        fetchNotes();
      } else {
        alert(data.message || "Failed to create note");
      }
    } catch (error) {
      console.error("Error creating note:", error);
    }
  };

  const handleEditNote = (note) => {
    setEditingNote(note);
  };

  const handleUpdateNote = async (e) => {
    if (e) e.preventDefault();
    try {
      const response = await fetch(`http://localhost:8000/notesservice/${editingNote._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Token: token
        },
        body: JSON.stringify({
          noteText: editingNote.noteText,
          date: editingNote.date
        })
      });
      const data = await response.json();
      if (response.ok && data.code === 200) {
        alert("Clinical note updated!");
        setEditingNote(null);
        fetchNotes();
      } else {
        alert(data.message || "Failed to update note");
      }
    } catch (error) {
      console.error("Error updating note:", error);
    }
  };

  const handleDeleteNote = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }
    try {
      const response = await fetch(`http://localhost:8000/notesservice/${id}`, {
        method: "DELETE",
        headers: { Token: token }
      });
      const data = await response.json();
      if (response.ok && data.code === 200) {
        alert("Note deleted successfully!");
        fetchNotes();
      } else {
        alert(data.message || "Failed to delete note");
      }
    } catch (error) {
      console.error("Error deleting note:", error);
    }
  };

  const totalPages = Math.ceil(notes.length / itemsPerPage);
  const activePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const indexOfLastNote = activePage * itemsPerPage;
  const indexOfFirstNote = indexOfLastNote - itemsPerPage;
  const currentNotes = notes.slice(indexOfFirstNote, indexOfLastNote);

  return (
    <div>
      <h1 className="page-title">Clinical Notes & Records</h1>
      <p className="page-subtitle">
        {role === 1 
          ? "View clinical history and doctor recommendations" 
          : "Add and manage consultation notes for patients"}
      </p>

      {/* Dentist/Admin Form */}
      {(role === 2 || role === 3) && !editingNote && (
        <div className="appointment-form" style={{ marginBottom: "32px", maxWidth: "600px" }}>
          <h3>Add Patient Clinical Note</h3>
          <form onSubmit={handleCreateNote}>
            <div className="form-group">
              <label>Select Patient</label>
              <select 
                value={newNote.patientId} 
                onChange={(e) => handlePatientChange(e.target.value)}
                required
              >
                <option value="">-- Select Patient --</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.fullname} ({p.email})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Date</label>
              <input 
                type="date" 
                value={newNote.date} 
                onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Clinical Note Details</label>
              <textarea 
                placeholder="Write clinical findings, prescription, and recommendations..."
                value={newNote.noteText} 
                onChange={(e) => setNewNote({ ...newNote, noteText: e.target.value })}
                rows="4"
                style={{
                  width: "100%", 
                  background: "#fff", 
                  border: "1px solid var(--border)",
                  color: "var(--text-main)",
                  borderRadius: "var(--radius-sm)",
                  padding: "12px",
                  outline: "none",
                  resize: "vertical",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                  fontSize: "15px"
                }}
                required
              />
            </div>

            <button type="submit">Save Clinical Note</button>
          </form>
        </div>
      )}

      {/* Edit Form */}
      {editingNote && (
        <div className="appointment-form" style={{ marginBottom: "32px", maxWidth: "600px" }}>
          <h3>Edit Clinical Note for {editingNote.patientName}</h3>
          <form onSubmit={handleUpdateNote}>
            <div className="form-group">
              <label>Date</label>
              <input 
                type="date" 
                value={editingNote.date} 
                onChange={(e) => setEditingNote({ ...editingNote, date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Clinical Note Details</label>
              <textarea 
                value={editingNote.noteText} 
                onChange={(e) => setEditingNote({ ...editingNote, noteText: e.target.value })}
                rows="4"
                style={{
                  width: "100%", 
                  background: "#fff", 
                  border: "1px solid var(--border)",
                  color: "var(--text-main)",
                  borderRadius: "var(--radius-sm)",
                  padding: "12px",
                  outline: "none",
                  resize: "vertical",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                  fontSize: "15px"
                }}
                required
              />
            </div>

            <div style={{ display: "flex", gap: "12px" }}>
              <button type="submit" style={{ flex: 1 }}>Update Note</button>
              <button 
                type="button" 
                onClick={() => setEditingNote(null)} 
                style={{ flex: 1, background: "rgba(255,255,255,0.15)", color: "#fff" }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <h3>All Clinical Records</h3>
      {loading ? (
        <p>Loading clinical notes...</p>
      ) : notes.length === 0 ? (
        <div className="empty-state">No clinical notes recorded yet.</div>
      ) : (
        <>
          <div className="table-container">
            <table className="appointment-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patient Name</th>
                  <th>Dentist</th>
                  <th>Clinical Notes & Treatment</th>
                  {(role === 2 || role === 3) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {currentNotes.map((note) => (
                  <tr key={note._id}>
                    <td>{note.date}</td>
                    <td>{note.patientName}</td>
                    <td>{note.dentistName}</td>
                    <td style={{ whiteSpace: "pre-wrap", maxWidth: "400px" }}>{note.noteText}</td>
                    {(role === 2 || role === 3) && (
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button 
                            onClick={() => handleEditNote(note)}
                            style={{
                              padding: "6px 12px",
                              fontSize: "12px",
                              background: "rgba(33, 150, 243, 0.2)",
                              color: "#90caf9",
                              border: "1px solid rgba(33, 150, 243, 0.4)",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteNote(note._id)}
                            style={{
                              padding: "6px 12px",
                              fontSize: "12px",
                              background: "rgba(244, 67, 54, 0.2)",
                              color: "#ef9a9a",
                              border: "1px solid rgba(244, 67, 54, 0.4)",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {notes.length > itemsPerPage && (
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

export default Notes;
