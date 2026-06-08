import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

function CreateTree() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    family_name: "",
    root_name: "",
    root_gender: "",
    society_type: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Authorization header is added automatically by the API interceptor
      const response = await API.post("/tree/create", formData);
      // Go directly to the newly created tree
      navigate(`/tree/${response.data.tree_id}`);
    } catch (error) {
      console.error(error);
      alert("Failed to create tree. Please try again.");
    }
  };

  return (

    <div className="min-h-screen bg-gray-100 flex items-center justify-center">

      <form
        onSubmit={handleSubmit}
        className="bg-white p-10 rounded-xl shadow-lg w-[500px]"
      >

        <h1 className="text-3xl font-bold mb-8 text-center">
          Create Family Tree
        </h1>

        <input
          type="text"
          name="family_name"
          placeholder="Family Name"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        />

        <input
          type="text"
          name="root_name"
          placeholder="Root Ancestor Name"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        />

        <select
          name="root_gender"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        >

          <option value="">
            Select Gender
          </option>

          <option value="Male">
            Male
          </option>

          <option value="Female">
            Female
          </option>

        </select>

        <select
          name="society_type"
          className="w-full border p-3 mb-6 rounded-lg"
          onChange={handleChange}
        >

          <option value="">
            Select Society
          </option>

          <option value="PAT">
            Patriarchal
          </option>

          <option value="MAT">
            Matriarchal
          </option>

        </select>

        <button
          type="submit"
          className="w-full bg-black text-white p-3 rounded-lg"
        >
          Create Tree
        </button>

      </form>

    </div>
  );
}

export default CreateTree;