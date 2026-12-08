import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import "./List.css";
import { foodApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";
import { formatPrice } from "../../constants.js";

const List = () => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchList = useCallback(async () => {
    try {
      setList(await foodApi.list());
    } catch (error) {
      toast.error(errorMessage(error, "Could not load the menu"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const removeFood = async (food) => {
    if (!window.confirm(`Remove "${food.name}" from the menu?`)) return;
    try {
      await foodApi.remove(food._id);
      toast.success("Food Removed Successfully");
      await fetchList();
    } catch (error) {
      toast.error(errorMessage(error, "Cannot remove food"));
    }
  };

  const toggleAvailability = async (food) => {
    try {
      await foodApi.update(food._id, { isAvailable: food.isAvailable === false });
      await fetchList();
    } catch (error) {
      toast.error(errorMessage(error, "Cannot update food"));
    }
  };

  const changePrice = async (food) => {
    const answer = window.prompt(`New price for ${food.name} (Rs)`, food.price);
    if (answer === null) return;
    const price = Number(answer);
    if (!(price > 0)) {
      toast.error("Enter a price greater than zero");
      return;
    }
    try {
      await foodApi.update(food._id, { price });
      toast.success("Price updated");
      await fetchList();
    } catch (error) {
      toast.error(errorMessage(error, "Cannot update price"));
    }
  };

  return (
    <div className="list add flex-col">
      <p>Food List</p>
      <div className="list-table">
        <div className="list-table-format title">
          <b>Image</b>
          <b>Name</b>
          <b>Category</b>
          <b>Price</b>
          <b>Available</b>
          <b>Action</b>
        </div>
        {loading && <span className="empty-note">Loading menu...</span>}
        {!loading && list.length === 0 && <span className="empty-note">The menu is empty. Add your first item.</span>}
        {list.map((item) => (
          <div key={item._id} className="list-table-format" data-testid="food-row">
            <img src={item.image} alt="" />
            <p>{item.name}</p>
            <p>{item.category}</p>
            <p>
              <button type="button" className="link-button" onClick={() => changePrice(item)} title="Change price">
                {formatPrice(item.price)}
              </button>
            </p>
            <p>
              <button
                type="button"
                className={`pill ${item.isAvailable === false ? "pill-off" : "pill-on"}`}
                onClick={() => toggleAvailability(item)}
                title="Toggle availability"
              >
                {item.isAvailable === false ? "Sold out" : "Available"}
              </button>
            </p>
            <p>
              <button type="button" className="cursor link-button" onClick={() => removeFood(item)} aria-label={`Remove ${item.name}`}>
                Remove
              </button>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default List;
