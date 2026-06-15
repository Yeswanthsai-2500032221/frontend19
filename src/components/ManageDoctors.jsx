import { useState, useEffect } from "react";

function ManageDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    fullname: "",
    email: "",
    phone: "",
    password: "",
    specialization: "General Dentist"
  });
  const [editingDoctor, setEditingDoctor] = useState(null);

  const token = localStorage.getItem("token");

  const fetchDoctors = async () => {
    if (!token) return;
    try {
      const response = await fetch("http://localhost:8000/authservice/getallusers/0/100", {
        headers: { Token: token }
      });
      const data = await response.json();
      const usersList = data.content || data || [];
      const doctorsList = usersList.filter(u => u.role === 2);
      setDoctors(doctorsList);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching doctors:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleAddDoctor = async (e) => {
    if (e) e.preventDefault();
    if (!newDoctor.fullname || !newDoctor.email || !newDoctor.phone || !newDoctor.password) {
      alert("Please fill in all fields");
      return;
    }

    if (!/^\d{10}$/.test(newDoctor.phone)) {
      alert("Phone number must be exactly 10 digits");
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/authservice/saveuser", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Token: token
        },
        body: JSON.stringify({
          fullname: newDoctor.fullname,
          email: newDoctor.email,
          phone: newDoctor.phone,
          password: newDoctor.password,
          specialization: newDoctor.specialization,
          role: 2, // Dentist
          status: 1 // Active
        })
      });
      const data = await response.json();
      alert(data.message || "Doctor registered successfully!");
      setNewDoctor({ fullname: "", email: "", phone: "", password: "", specialization: "General Dentist" });
      setShowAddForm(false);
      fetchDoctors();
    } catch (error) {
      console.error("Error adding doctor:", error);
      alert("Failed to register doctor");
    }
  };

  const handleUpdateDoctor = async (e) => {
    if (e) e.preventDefault();
    if (!editingDoctor.fullname || !editingDoctor.email || !editingDoctor.phone) {
      alert("Please fill in all fields");
      return;
    }

    if (!/^\d{10}$/.test(editingDoctor.phone)) {
      alert("Phone number must be exactly 10 digits");
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/authservice/updateuser/${editingDoctor.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Token: token
        },
        body: JSON.stringify({
          fullname: editingDoctor.fullname,
          email: editingDoctor.email,
          phone: editingDoctor.phone,
          password: editingDoctor.password,
          specialization: editingDoctor.specialization || "General Dentist",
          role: 2,
          status: editingDoctor.status
        })
      });
      const data = await response.json();
      alert(data.message || "Doctor details updated!");
      setEditingDoctor(null);
      fetchDoctors();
    } catch (error) {
      console.error("Error updating doctor:", error);
      alert("Failed to update doctor");
    }
  };

  const handleDeleteDoctor = async (id) => {
    if (!window.confirm("Are you sure you want to delete this doctor? They will be permanently removed from users database.")) {
      return;
    }
    try {
      const response = await fetch(`http://localhost:8000/authservice/deleteuser/${id}`, {
        method: "DELETE",
        headers: { Token: token }
      });
      const data = await response.json();
      alert(data.message || "Doctor deleted successfully.");
      fetchDoctors();
    } catch (error) {
      console.error("Error deleting doctor:", error);
      alert("Failed to delete doctor");
    }
  };

  const totalPages = Math.ceil(doctors.length / itemsPerPage);
  const activePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const indexOfLastDoctor = activePage * itemsPerPage;
  const indexOfFirstDoctor = indexOfLastDoctor - itemsPerPage;
  const currentDoctors = doctors.slice(indexOfFirstDoctor, indexOfLastDoctor);

  return (
    <div>
      <h1 className="page-title">Manage Dentists</h1>
      <p className="page-subtitle">Configure doctor directories and clinical credentials</p>

      {/* Register New Doctor Form */}
      {!showAddForm && !editingDoctor && (
        <button 
          onClick={() => setShowAddForm(true)} 
          style={{ marginBottom: "24px" }}
        >
          Add New Dentist
        </button>
      )}

      {showAddForm && (
        <div className="appointment-form" style={{ marginBottom: "32px", maxWidth: "600px" }}>
          <h3>Register New Dentist</h3>
          <form onSubmit={handleAddDoctor}>
            <div className="form-group">
              <label>Doctor Full Name</label>
              <input 
                type="text" 
                placeholder="Dr. Sarah Smith"
                value={newDoctor.fullname} 
                onChange={(e) => setNewDoctor({ ...newDoctor, fullname: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                placeholder="sarah@medcare.com"
                value={newDoctor.email} 
                onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Mobile Number</label>
              <input 
                type="text" 
                placeholder="10 digit number"
                maxLength={10}
                value={newDoctor.phone} 
                onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value.replace(/\D/g, "") })}
                required
              />
            </div>

            <div className="form-group">
              <label>Specialization</label>
              <select
                value={newDoctor.specialization}
                onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                required
              >
                <option value="General Dentist">General Dentist</option>
                <option value="Orthodontist">Orthodontist</option>
                <option value="Endodontist">Endodontist</option>
                <option value="Periodontist">Periodontist</option>
                <option value="Prosthodontist">Prosthodontist</option>
                <option value="Oral Surgeon">Oral Surgeon</option>
                <option value="Pediatric Dentist">Pediatric Dentist</option>
              </select>
            </div>

            <div className="form-group">
              <label>Credentials Password</label>
              <input 
                type="password" 
                placeholder="Enter password"
                value={newDoctor.password} 
                onChange={(e) => setNewDoctor({ ...newDoctor, password: e.target.value })}
                required
              />
            </div>

            <div style={{ display: "flex", gap: "12px" }}>
              <button type="submit" style={{ flex: 1 }}>Save Credentials</button>
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)} 
                style={{ flex: 1, background: "rgba(255,255,255,0.15)", color: "#fff" }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Doctor Form */}
      {editingDoctor && (
        <div className="appointment-form" style={{ marginBottom: "32px", maxWidth: "600px" }}>
          <h3>Edit Dentist Profile for {editingDoctor.fullname}</h3>
          <form onSubmit={handleUpdateDoctor}>
            <div className="form-group">
              <label>Full Name</label>
              <input 
                type="text" 
                value={editingDoctor.fullname} 
                onChange={(e) => setEditingDoctor({ ...editingDoctor, fullname: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                value={editingDoctor.email} 
                onChange={(e) => setEditingDoctor({ ...editingDoctor, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Mobile Number</label>
              <input 
                type="text" 
                maxLength={10}
                value={editingDoctor.phone} 
                onChange={(e) => setEditingDoctor({ ...editingDoctor, phone: e.target.value.replace(/\D/g, "") })}
                required
              />
            </div>

            <div className="form-group">
              <label>Specialization</label>
              <select 
                value={editingDoctor.specialization || "General Dentist"} 
                onChange={(e) => setEditingDoctor({ ...editingDoctor, specialization: e.target.value })}
                required
              >
                <option value="General Dentist">General Dentist</option>
                <option value="Orthodontist">Orthodontist</option>
                <option value="Endodontist">Endodontist</option>
                <option value="Periodontist">Periodontist</option>
                <option value="Prosthodontist">Prosthodontist</option>
                <option value="Oral Surgeon">Oral Surgeon</option>
                <option value="Pediatric Dentist">Pediatric Dentist</option>
              </select>
            </div>

            <div className="form-group">
              <label>Status (1 = Active, 0 = Inactive)</label>
              <select 
                value={editingDoctor.status} 
                onChange={(e) => setEditingDoctor({ ...editingDoctor, status: parseInt(e.target.value) })}
              >
                <option value={1}>Active</option>
                <option value={0}>Inactive</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "12px" }}>
              <button type="submit" style={{ flex: 1 }}>Update Dentist</button>
              <button 
                type="button" 
                onClick={() => setEditingDoctor(null)} 
                style={{ flex: 1, background: "rgba(255,255,255,0.15)", color: "#fff" }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Doctors Table */}
      <h3>Active Dentists List</h3>
      {loading ? (
        <p>Loading dentists directories...</p>
      ) : doctors.length === 0 ? (
        <div className="empty-state">No dentists registered yet.</div>
      ) : (
        <>
          <div className="table-container">
            <table className="appointment-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Doctor Name</th>
                  <th>Specialization</th>
                  <th>Email Address</th>
                  <th>Mobile Number</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentDoctors.map(doc => (
                  <tr key={doc.id}>
                    <td>{doc.id}</td>
                    <td>{doc.fullname}</td>
                    <td>{doc.specialization || "General Dentist"}</td>
                    <td>{doc.email}</td>
                    <td>{doc.phone}</td>
                    <td>
                      <span className={`badge ${doc.status === 1 ? "badge-success" : "badge-pending"}`}>
                        {doc.status === 1 ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button 
                          onClick={() => setEditingDoctor(doc)}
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
                          onClick={() => handleDeleteDoctor(doc.id)}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {doctors.length > itemsPerPage && (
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

export default ManageDoctors;
