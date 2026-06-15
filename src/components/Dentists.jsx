import { useState, useEffect } from "react";

function Dentists() {
  const [dentistsList, setDentistsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  useEffect(() => {
    const fetchDentists = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        // Fetch all registered users
        const response = await fetch("http://localhost:8000/authservice/getallusers/0/100", {
          headers: { Token: token }
        });
        const data = await response.json();
        const usersList = Array.isArray(data?.content) 
          ? data.content 
          : (Array.isArray(data) ? data : []);
        const filtered = usersList.filter(u => u.role === 2); // Filter only Dentists
        
        // Fetch active slots
        const slotsResponse = await fetch("http://localhost:8000/appointmentservice/slots");
        const slots = await slotsResponse.json();
        const validSlots = Array.isArray(slots) ? slots : [];
        
        // Map to include specialization/experience and check availability
        const mapped = filtered.map(doc => {
          const cleanDentistName = doc.fullname.toLowerCase().replace("(dentist)", "").replace(/\./g, "").trim();
          const hasActiveSlot = validSlots.some(slot => {
            const cleanProvider = slot.providerName.toLowerCase().replace(/\./g, "").trim();
            return (cleanProvider.includes(cleanDentistName) || cleanDentistName.includes(cleanProvider)) && slot.available;
          });

          return {
            ...doc,
            specialization: doc.specialization || "General Dentist",
            experience: "5+ Years Experience",
            isActuallyAvailable: doc.status === 1 && hasActiveSlot
          };
        });
        
        setDentistsList(mapped);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching dentists:", error);
        setLoading(false);
      }
    };

    fetchDentists();
  }, []);

  if (loading) {
    return (
      <div>
        <h1 className="page-title">Our Dentists</h1>
        <p>Loading dentists list...</p>
      </div>
    );
  }

  const totalPages = Math.ceil(dentistsList.length / itemsPerPage);
  const activePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const indexOfLastDentist = activePage * itemsPerPage;
  const indexOfFirstDentist = indexOfLastDentist - itemsPerPage;
  const currentDentists = dentistsList.slice(indexOfFirstDentist, indexOfLastDentist);

  return (
    <div>
      <h1 className="page-title">
        Our Dentists
      </h1>

      <div className="doctor-grid">
        {currentDentists.map((doctor) => (
          <div
            className="doctor-card"
            key={doctor.id}
          >
            <h2>{doctor.fullname}</h2>

            <p>
              {doctor.specialization}
            </p>

            <span>
              {doctor.experience}
            </span>

            <button 
              className={doctor.isActuallyAvailable ? "available-btn" : "unavailable-btn"}
              style={{
                background: doctor.isActuallyAvailable ? "" : "rgba(255, 255, 255, 0.15)",
                color: doctor.isActuallyAvailable ? "" : "#64748b",
                border: doctor.isActuallyAvailable ? "" : "1px solid var(--border)",
                cursor: doctor.isActuallyAvailable ? "pointer" : "not-allowed"
              }}
              disabled={!doctor.isActuallyAvailable}
            >
              {doctor.isActuallyAvailable ? "Available" : "Not Available"}
            </button>
          </div>
        ))}
      </div>

      {dentistsList.length > itemsPerPage && (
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
    </div>
  );
}

export default Dentists;