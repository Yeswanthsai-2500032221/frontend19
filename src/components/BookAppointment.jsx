import { useState, useEffect } from "react";

const TOOTH_ISSUES = [
  { id: "general", label: "Routine cleaning / Cavity / General checkup", spec: "General Dentist" },
  { id: "crooked", label: "Crooked teeth / Braces / Alignment", spec: "Orthodontist" },
  { id: "toothache", label: "Severe toothache / Root canal / Infection", spec: "Endodontist" },
  { id: "gums", label: "Bleeding or swollen gums / Gum issues", spec: "Periodontist" },
  { id: "missing", label: "Missing teeth / Crowns / Bridges / Dentures", spec: "Prosthodontist" },
  { id: "extraction", label: "Wisdom tooth extraction / Oral Surgery", spec: "Oral Surgeon" },
  { id: "pediatric", label: "Child's dental checkup", spec: "Pediatric Dentist" }
];

function BookAppointment() {
  const [slots, setSlots] = useState([]);
  const [dentists, setDentists] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [selectedIssueId, setSelectedIssueId] = useState("");
  const [selectedDentistId, setSelectedDentistId] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [illnessNotes, setIllnessNotes] = useState("");

  const fetchInitialData = async () => {
    const token = localStorage.getItem("token");
    try {
      // Fetch active dentists
      let activeDentists = [];
      if (token) {
        const dentistRes = await fetch("http://localhost:8000/authservice/getallusers/0/100", {
          headers: { Token: token }
        });
        const dentistData = await dentistRes.json();
        const usersList = dentistData.content || dentistData || [];
        activeDentists = usersList.filter(u => u.role === 2 && u.status === 1);
        setDentists(activeDentists);
      }

      // Fetch availability slots
      const slotsRes = await fetch("http://localhost:8000/appointmentservice/slots");
      const slotsData = await slotsRes.json();
      const todayStr = new Date().toLocaleDateString('en-CA');
      // Filter out past slots
      const futureSlots = (slotsData || []).filter(slot => slot.slotDate >= todayStr && slot.available);
      setSlots(futureSlots);
      
      setLoading(false);
    } catch (error) {
      console.error("Error fetching initial booking data:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleBook = async () => {
    if (!selectedIssueId) {
      alert("Please select your tooth issue");
      return;
    }

    if (!selectedDentistId) {
      alert("Please select a dentist");
      return;
    }

    if (!selectedSlotId) {
      alert("Please select an available shift/date slot");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login first");
      return;
    }

    const selectedIssue = TOOTH_ISSUES.find(i => i.id === selectedIssueId);
    const issueLabel = selectedIssue ? selectedIssue.label : "General Consultation";
    const fullIllness = illnessNotes.trim()
      ? `${issueLabel} - ${illnessNotes.trim()}`
      : issueLabel;

    try {
      const response = await fetch(
        `http://localhost:8000/appointmentservice/book/${selectedSlotId}?illness=${encodeURIComponent(fullIllness)}`,
        {
          method: "POST",
          headers: {
            "Token": token,
          },
        }
      );

      const data = await response.json();
      if (data && data.id) {
        alert("Appointment requested successfully! Status is PENDING approval.");
        setSelectedIssueId("");
        setSelectedDentistId("");
        setSelectedSlotId("");
        setIllnessNotes("");
        fetchInitialData();
      } else {
        alert("Booking failed. Please try again. (The slot might be fully booked).");
      }
    } catch (error) {
      console.error("Error booking appointment:", error);
      alert("Failed to book appointment");
    }
  };

  const fullname = localStorage.getItem("fullname") || "Patient";
  const selectedIssue = TOOTH_ISSUES.find(i => i.id === selectedIssueId);
  const recommendedSpec = selectedIssue ? selectedIssue.spec : null;
  const suggestedDentists = recommendedSpec
    ? dentists.filter(d => (d.specialization || "General Dentist") === recommendedSpec)
    : [];

  // Get active dentist name
  const activeDentist = dentists.find(d => d.id.toString() === selectedDentistId.toString());
  
  // Filter available slots for the selected dentist where bookings < maxCapacity
  const filteredSlots = activeDentist
    ? slots.filter(slot => {
        const cleanDentistName = activeDentist.fullname.toLowerCase().replace("(dentist)", "").replace(/\./g, "").trim();
        const cleanProvider = slot.providerName.toLowerCase().replace(/\./g, "").trim();
        const isMatch = cleanProvider.includes(cleanDentistName) || cleanDentistName.includes(cleanProvider);
        const hasSpotsLeft = slot.bookedCount < slot.maxCapacity;
        return isMatch && hasSpotsLeft;
      })
    : [];

  return (
    <div>
      <h1 className="page-title">Book Appointment</h1>
      <p className="page-subtitle">Select your symptoms and pick an available dental shift</p>

      <div className="appointment-form" style={{ maxWidth: "100%" }}>
        <div className="form-group">
          <label>Patient Name</label>
          <input
            type="text"
            value={fullname}
            readOnly
            disabled
            style={{ background: "rgba(255, 255, 255, 0.05)", cursor: "not-allowed" }}
          />
        </div>

        {/* Tooth Issue Dropdown */}
        <div className="form-group">
          <label>What tooth issue are you experiencing?</label>
          <select
            value={selectedIssueId}
            onChange={(e) => {
              setSelectedIssueId(e.target.value);
              setSelectedDentistId(""); // Reset dentist selection
              setSelectedSlotId("");    // Reset slot selection
            }}
            required
          >
            <option value="">Select Tooth Issue</option>
            {TOOTH_ISSUES.map(issue => (
              <option key={issue.id} value={issue.id}>{issue.label}</option>
            ))}
          </select>
        </div>

        {/* Dentist Suggestions Box */}
        {selectedIssueId && (
          <div className="suggestion-box" style={{
            background: "rgba(79, 70, 229, 0.05)",
            border: "1px solid rgba(79, 70, 229, 0.15)",
            padding: "16px",
            borderRadius: "8px",
            marginBottom: "12px"
          }}>
            <h4 style={{ margin: "0 0 8px 0", color: "var(--primary)" }}>
              💡 Recommended Specialization: {recommendedSpec}
            </h4>
            <p style={{ margin: "0 0 12px 0", fontSize: "14px", color: "var(--text-muted)" }}>
              We suggest consulting the following specialized dentist(s) for your issue:
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {suggestedDentists.length === 0 ? (
                <span style={{ fontSize: "14px", color: "var(--text-muted)" }}>
                  No specialized dentists currently available. You can consult any of our General Dentists.
                </span>
              ) : (
                suggestedDentists.map(d => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDentistId(d.id.toString());
                      setSelectedSlotId(""); // Reset slot
                    }}
                    style={{
                      padding: "6px 12px",
                      fontSize: "12px",
                      background: selectedDentistId === d.id.toString() ? "var(--primary)" : "rgba(255,255,255,0.8)",
                      color: selectedDentistId === d.id.toString() ? "#fff" : "var(--text-main)",
                      border: "1px solid var(--border)",
                      borderRadius: "6px",
                      cursor: "pointer",
                      transition: "all 0.2s"
                    }}
                  >
                    {d.fullname} (Select)
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Dentist Dropdown */}
        <div className="form-group">
          <label>Select Dentist</label>
          <select
            value={selectedDentistId}
            onChange={(e) => {
              setSelectedDentistId(e.target.value);
              setSelectedSlotId(""); // Reset slot
            }}
            required
            disabled={loading}
          >
            <option value="">{loading ? "Loading dentists..." : "Select Dentist"}</option>
            {dentists.map(d => (
              <option key={d.id} value={d.id}>
                {d.fullname} ({d.specialization || "General Dentist"})
              </option>
            ))}
          </select>
        </div>

        {/* Available Shifts Dropdown */}
        {selectedDentistId && (
          <div className="form-group">
            <label>Available Shifts & Dates</label>
            {filteredSlots.length === 0 ? (
              <div style={{
                color: "var(--danger)",
                fontSize: "14px",
                padding: "10px",
                background: "var(--danger-light)",
                borderRadius: "6px",
                border: "1px solid rgba(239, 68, 68, 0.2)"
              }}>
                ✗ No active shifts scheduled with remaining capacity for this dentist.
              </div>
            ) : (
              <select
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                required
              >
                <option value="">Select Scheduled Shift</option>
                {filteredSlots.map(slot => {
                  const spotsLeft = slot.maxCapacity - slot.bookedCount;
                  return (
                    <option key={slot.id} value={slot.id}>
                      {slot.slotDate} ({slot.startTime} - {slot.endTime}) — {spotsLeft} of {slot.maxCapacity} spots left
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        )}

        {/* Additional Notes notes input */}
        <div className="form-group">
          <label>Additional Notes / Symptoms (Optional)</label>
          <textarea
            placeholder="e.g. Pain is in bottom-left molar, started two days ago"
            value={illnessNotes}
            onChange={(e) => setIllnessNotes(e.target.value)}
            rows={3}
            style={{
              width: "100%",
              background: "#fff",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              color: "var(--text-main)",
              padding: "10px",
              fontFamily: "inherit",
              boxSizing: "border-box",
              resize: "vertical"
            }}
          />
        </div>

        <button 
          onClick={handleBook} 
          disabled={loading || !selectedSlotId}
          style={{
            width: "100%",
            padding: "12px",
            fontSize: "16px",
            background: selectedSlotId ? "var(--primary)" : "#cbd5e1",
            color: selectedSlotId ? "#fff" : "#64748b",
            cursor: selectedSlotId ? "pointer" : "not-allowed",
            border: "none",
            borderRadius: "6px",
            fontWeight: "600",
            transition: "all 0.2s"
          }}
        >
          Book Selected Appointment
        </button>
      </div>
    </div>
  );
}

export default BookAppointment;