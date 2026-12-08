import React from "react";
import { IoFastFood } from "react-icons/io5";
import "./Brand.css";

const Brand = ({ light = false }) => (
  <span className={`brand ${light ? "brand-light" : ""}`} aria-label="Foodify">
    <IoFastFood className="brand-icon" aria-hidden="true" />
    <span>
      Food<b>ify</b>
    </span>
  </span>
);

export default Brand;
