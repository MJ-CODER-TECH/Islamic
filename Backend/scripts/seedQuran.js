"use strict";

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const Surah = require("../src/models/Surah"); // apna path lagao
const Ayah = require("../src/models/Ayah"); // apna path lagao

const API = "https://api.alquran.cloud/v1/quran/quran-uthmani";
const BISMILLAH_WORDS = 4; // "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"

// Apni constants file ke hisaab se adjust karo
const PUBLISHED = "published";
const REVELATION = { Meccan: "meccan", Medinan: "medinan" };
// Optional: Kanzul Iman file  -> { "1": ["ayah1 tarjuma", ...], "2": [...] }
const TRANSLATION_FILE = path.join(__dirname, "data", "kanzul-iman.json");

function loadTranslations() {
  if (!fs.existsSync(TRANSLATION_FILE)) return null;
  return JSON.parse(fs.readFileSync(TRANSLATION_FILE, "utf8"));
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const res = await fetch(API);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const { data } = await res.json();

  const translations = loadTranslations();

  for (const s of data.surahs) {
    const surah = await Surah.findOneAndUpdate(
      { number: s.number },
      {
        $set: {
          number: s.number,
          arabicName: s.name,
          transliteration: s.englishName,
          englishName: s.englishNameTranslation,
          revelationType: REVELATION[s.revelationType],
          totalAyahs: s.ayahs.length,
          status: PUBLISHED,
          "metadata.hasBismillahAyah": s.number === 9 ? false : true,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      },
    );

    const ops = s.ayahs.map((a, i) => {
      let text = a.text;

      // API Ayah 1 me Bismillah jod deti hai (Fatiha aur Tawbah ke ilawa) - hatao
      if (a.numberInSurah === 1 && s.number !== 1 && s.number !== 9) {
        text = text.split(" ").slice(BISMILLAH_WORDS).join(" ");
      }

      const set = {
        surahId: surah._id,
        ayahNumber: a.numberInSurah,
        arabicText: text,
        status: PUBLISHED,
      };
      if (translations?.[s.number]?.[i])
        set.translation = translations[s.number][i];

      return {
        updateOne: {
          filter: { surahId: surah._id, ayahNumber: a.numberInSurah },
          update: { $set: set },
          upsert: true,
        },
      };
    });

    await Ayah.bulkWrite(ops);
    console.log(`Surah ${s.number} ${s.englishName}: ${ops.length} ayahs`);
  }

  const [sc, ac] = await Promise.all([
    Surah.countDocuments(),
    Ayah.countDocuments(),
  ]);
  console.log(`Done. Surahs: ${sc} (114), Ayahs: ${ac} (6236)`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
