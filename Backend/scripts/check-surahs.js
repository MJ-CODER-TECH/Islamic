"use strict";

require("dotenv").config();

const mongoose = require("mongoose");
const Surah = require("../src/models/Surah");

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const surahs = await Surah.find({})
    .select("number arabicName status")
    .sort({ number: 1 })
    .lean();

  const numbers = surahs.map((s) => s.number);
  const missing = [];

  for (let number = 1; number <= 114; number += 1) {
    if (!numbers.includes(number)) {
      missing.push(number);
    }
  }

  const duplicates = numbers.filter(
    (number, index) => numbers.indexOf(number) !== index,
  );

  console.log("Total database documents:", surahs.length);
  console.log("Unique Surah numbers:", new Set(numbers).size);
  console.log("Missing Surah numbers:", missing);
  console.log("Duplicate numbers:", [...new Set(duplicates)]);

  console.log(
    "Published Surahs:",
    surahs.filter((s) => s.status === "published").length,
  );

  console.log(
    "Draft Surahs:",
    surahs.filter((s) => s.status === "draft").length,
  );

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
