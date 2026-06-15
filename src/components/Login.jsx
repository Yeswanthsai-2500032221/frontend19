import { useState } from "react";

function Login({ setIsLoggedIn, setShowSignup }) {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    if (e) e.preventDefault();

    try {

      const response = await fetch(
        "http://localhost:8000/authservice/signin",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email,
            password: password,
          }),
        }
      );

      const data = await response.json();

      console.log(data);

      if (data.Token && data.success) {

        localStorage.setItem("token", data.Token);
        localStorage.setItem("fullname", data.fullname || "User");
        localStorage.setItem("email", data.email);
        localStorage.setItem("role", data.role);
        localStorage.setItem("userId", data.id);

        alert("Login Success");

        setIsLoggedIn(true);

      } else {

        alert(data.message || "Invalid Credentials");
      }

    } catch (error) {

      console.log(error);

      alert("Server Error");
    }
  };

  return (

    <div className="auth-container">
      <div className="auth-box">

        <h1 className="auth-title">
          User Login
        </h1>

        <p className="auth-subtitle">
          Welcome back! Please login
        </p>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Enter Email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            required
          />

          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            required
          />

          <button type="submit">
            Login
          </button>
        </form>

        <p className="auth-toggle">
          Don't have an account?{" "}
          <span onClick={() => setShowSignup(true)}>
            Sign Up
          </span>
        </p>

      </div>
    </div>
  );
}

export default Login;