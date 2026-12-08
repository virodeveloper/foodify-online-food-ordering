import React, { useState } from "react";
import toast from "react-hot-toast";
import "./Add.css";
import { foodApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";
import { CATEGORIES } from "../../constants.js";

const EMPTY = {
  name: "",
  description: "",
  price: "",
  category: CATEGORIES[0],
  type: "Veg",
  serve: "",
  image: "",
};

const Add = () => {
  const [data, setData] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const onChange = (event) => {
    const { name, value } = event.target;
    setData((current) => ({ ...current, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await foodApi.add({ ...data, price: Number(data.price) });
      setData(EMPTY);
      toast.success(response.message);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to add food item"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="add">
      <form className="flex-col" onSubmit={onSubmit}>
        <h2 className="Heading">Add Items</h2>

        <div className="add-product-name flex-col">
          <label htmlFor="name">Product Name</label>
          <input id="name" name="name" onChange={onChange} value={data.name} type="text" placeholder="Enter Product Name" required />
        </div>

        <div className="add-product-description flex-col">
          <label htmlFor="description">Product Description</label>
          <textarea id="description" name="description" onChange={onChange} value={data.description} placeholder="Enter Product Description" rows="5" required />
        </div>

        <div className="add-img-upload flex-col">
          <label htmlFor="image">Image URL</label>
          <input id="image" type="url" onChange={onChange} value={data.image} placeholder="https://..." name="image" required className="urlinput" />
          {data.image && <img className="add-preview" src={data.image} alt="Preview" />}
        </div>

        <div className="add-category-price">
          <div className="add-category flex-col">
            <label htmlFor="category">Category</label>
            <select id="category" onChange={onChange} value={data.category} name="category">
              {CATEGORIES.map((category) => (
                <option value={category} key={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="add-price flex-col">
            <label htmlFor="price">Price (Rs)</label>
            <input id="price" onChange={onChange} value={data.price} type="number" min="1" name="price" placeholder="Enter Price" required />
          </div>
        </div>

        <div className="add-category-price">
          <div className="add-category flex-col">
            <label htmlFor="type">Type</label>
            <select id="type" onChange={onChange} value={data.type} name="type">
              <option value="Veg">Veg</option>
              <option value="Non-Veg">Non-Veg</option>
            </select>
          </div>

          <div className="add-price flex-col">
            <label htmlFor="serve">Serves</label>
            <input id="serve" onChange={onChange} value={data.serve} type="text" name="serve" placeholder="e.g. 1 person" required />
          </div>
        </div>

        <button type="submit" className="add-button" disabled={saving}>
          {saving ? "Saving..." : "Add Product"}
        </button>
      </form>
    </div>
  );
};

export default Add;
