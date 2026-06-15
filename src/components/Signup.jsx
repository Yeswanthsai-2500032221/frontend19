import { useState } from "react";

function Signup({ setShowSignup }) {

  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async (e) => {
    if (e) e.preventDefault();

    if (!/^\d{10}$/.test(phone)) {
      alert("Phone number must be exactly 10 digits");
      return;
    }

    try {

      const response = await fetch(
        "http://localhost:8000/authservice/signup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullname,
            phone,
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      console.log(data);

      if (data.success) {
        alert("Account Created Successfully. Please login.");
        setShowSignup(false);
      } else {
        alert(data.message || "Signup Failed");
      }

    } catch (error) {

      console.log(error);

      alert("Signup Failed");
    }
  };

  return (

    <div className="auth-container">
      <div className="auth-box">

        <h1 className="auth-title">
          Create Account
        </h1>

        <p className="auth-subtitle">
          Signup to continue
        </p>

        <form onSubmit={handleSignup}>
          <input
            type="text"
            placeholder="Full Name"
            value={fullname}
            onChange={(e) =>
              setFullname(e.target.value)
            }
            required
          />

          <input
            type="text"
            placeholder="Phone Number"
            value={phone}
            maxLength={10}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              setPhone(val);
            }}
            required
          />

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            required
          />

          <button type="submit">
            Signup
          </button>
        </form>

        <p className="auth-toggle">
          Already have an account?{" "}
          <span onClick={() => setShowSignup(false)}>
            Login
          </span>
        </p>

      </div>
    </div>
  );
}

export default Signup;