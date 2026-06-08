import Modal from "react-modal";
import { useState } from "react";
import API from "../api/api";

Modal.setAppElement("#root");

function AddChildModal({

  isOpen,
  onClose,
  parentId,
  refreshTree,

}) {

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    gender: "",
    age: "",
    child_type: "",
    marital_status: "",
  });

  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      await API.post(
        "/tree/add-child",
        {
          parent_id: parentId,
          ...formData,
        }
      );

      alert("Child Added");

      refreshTree();

      onClose();

    } catch (error) {

      console.log(error);

      alert("Failed");
    }
  };

  return (

    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="bg-white p-10 rounded-xl w-[500px] mx-auto mt-20 shadow-xl"
      overlayClassName="fixed inset-0 bg-black/40"
    >

      <h1 className="text-3xl font-bold mb-6">
        Add Child
      </h1>

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          name="name"
          placeholder="Child Name"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        />

        <input
          type="email"
          name="email"
          placeholder="Email"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        />

        <input
          type="number"
          name="age"
          placeholder="Age"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        />

        <select
          name="gender"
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
          name="child_type"
          className="w-full border p-3 mb-4 rounded-lg"
          onChange={handleChange}
        >

          <option value="">
            Child Type
          </option>

          <option value="Biological">
            Biological
          </option>

          <option value="Adopted">
            Adopted
          </option>

        </select>

        <select
          name="marital_status"
          className="w-full border p-3 mb-6 rounded-lg"
          onChange={handleChange}
        >

          <option value="">
            Marital Status
          </option>

          <option value="Married">
            Married
          </option>

          <option value="Unmarried">
            Unmarried
          </option>

        </select>

        <button
          type="submit"
          className="w-full bg-black text-white p-3 rounded-lg"
        >
          Add Child
        </button>

      </form>

    </Modal>
  );
}

export default AddChildModal;