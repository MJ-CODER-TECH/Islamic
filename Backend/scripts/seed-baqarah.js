const https = require("https");
const { MongoClient, ObjectId } = require("mongodb");

const MONGO_URI = "mongodb://127.0.0.1:27017";
const DB_NAME = "sunni_dawate_islami";
const COLLECTION_NAME = "ayahs";

const surahId = new ObjectId("6abfcbec524d957e28462e81");
const createdBy = new ObjectId("6ab61ad1afd8a8c5270864de");
const updatedBy = new ObjectId("6ab61ad1afd8a8c5270864de");

const MAX_AYAH = 141;

const BASE_URL = "https://api.quran.com/api/v4/verses/by_chapter/2";

function getJSON(url) {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        {
          headers: {
            "User-Agent": "Mozilla/5.0",
            Accept: "application/json",
          },
        },
        (res) => {
          let data = "";

          res.on("data", (chunk) => {
            data += chunk;
          });

          res.on("end", () => {
            if (res.statusCode !== 200) {
              reject(
                new Error(`HTTP ${res.statusCode}\n${data.slice(0, 500)}`),
              );
              return;
            }

            try {
              resolve(JSON.parse(data));
            } catch (err) {
              reject(new Error("Invalid JSON response"));
            }
          });
        },
      )
      .on("error", reject);
  });
}

async function downloadAyahs() {
  const allAyahs = [];

  const perPage = 50;
  const totalPages = Math.ceil(MAX_AYAH / perPage);

  for (let page = 1; page <= totalPages; page++) {
    console.log(`📥 Downloading page ${page}/${totalPages}...`);

    const url =
      `${BASE_URL}?fields=text_indopak` +
      `&per_page=${perPage}` +
      `&page=${page}`;

    const data = await getJSON(url);

    if (!data.verses || !Array.isArray(data.verses)) {
      throw new Error(`No verses found on page ${page}`);
    }

    const pageAyahs = data.verses.filter((ayah) => {
      const number = Number(ayah.verse_number);

      return number >= 1 && number <= MAX_AYAH;
    });

    console.log(`   ✅ Page ${page}: ${pageAyahs.length} required Ayahs`);

    allAyahs.push(...pageAyahs);

    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  allAyahs.sort((a, b) => Number(a.verse_number) - Number(b.verse_number));

  const unique = new Map();

  for (const ayah of allAyahs) {
    const number = Number(ayah.verse_number);

    if (number >= 1 && number <= MAX_AYAH) {
      unique.set(number, ayah);
    }
  }

  return [...unique.values()].sort(
    (a, b) => Number(a.verse_number) - Number(b.verse_number),
  );
}

async function main() {
  let client;

  try {
    console.log("");
    console.log("==========================================");
    console.log("📖 AL-BAQARAH — AYAH 1 TO 141");
    console.log("==========================================");
    console.log("");

    // Download Ayahs
    const verses = await downloadAyahs();

    console.log("");
    console.log(`📊 Total downloaded: ${verses.length}`);

    if (verses.length !== MAX_AYAH) {
      throw new Error(
        `❌ Expected ${MAX_AYAH} Ayahs but received ${verses.length}`,
      );
    }

    // Check Arabic text
    for (const ayah of verses) {
      if (!ayah.text_indopak || ayah.text_indopak.trim() === "") {
        throw new Error(`❌ Missing Arabic text at Ayah ${ayah.verse_number}`);
      }
    }

    console.log(`✅ Arabic text available for all ${MAX_AYAH} Ayahs.`);

    // MongoDB
    console.log("");
    console.log("🔌 Connecting MongoDB...");

    client = new MongoClient(MONGO_URI);

    await client.connect();

    console.log("🟢 MongoDB connected.");

    const db = client.db(DB_NAME);
    const collection = db.collection(COLLECTION_NAME);

    // Delete old records
    console.log("");
    console.log("🗑️ Deleting old Al-Baqarah records...");

    const deleted = await collection.deleteMany({
      surahId: surahId,
    });

    console.log(`🗑️ Deleted: ${deleted.deletedCount}`);

    const now = new Date();

    // Prepare documents
    const documents = verses.map((ayah) => ({
      surahId: surahId,

      ayahNumber: Number(ayah.verse_number),

      arabicText: ayah.text_indopak,

      translation: "",

      transliteration: "",

      startTime: 0,

      endTime: 0,

      words: [],

      status: "published",

      createdBy: createdBy,

      updatedBy: updatedBy,

      createdAt: now,

      updatedAt: now,

      __v: 0,
    }));

    // Insert
    console.log("");
    console.log("📥 Inserting Ayahs 1–141...");

    const inserted = await collection.insertMany(documents);

    console.log(`✅ Inserted: ${inserted.insertedCount}`);

    // Verify count
    const count = await collection.countDocuments({
      surahId: surahId,
    });

    console.log("");
    console.log("==========================================");
    console.log("📊 DATABASE VERIFICATION");
    console.log("==========================================");

    console.log(`Total Ayahs: ${count}`);

    if (count !== MAX_AYAH) {
      throw new Error(
        `❌ Database has ${count} records. Expected exactly ${MAX_AYAH}.`,
      );
    }

    // Check important Ayahs
    const checkNumbers = [1, 50, 100, 141];

    for (const number of checkNumbers) {
      const ayah = await collection.findOne({
        surahId: surahId,
        ayahNumber: number,
      });

      console.log("");
      console.log(`🔹 AYAH ${number}`);

      if (ayah) {
        console.log(ayah.arabicText);
      } else {
        console.log("❌ NOT FOUND");
      }
    }

    // Make sure 142 does NOT exist
    const ayah142 = await collection.findOne({
      surahId: surahId,
      ayahNumber: 142,
    });

    console.log("");
    console.log("🔍 Checking Ayah 142...");

    if (ayah142) {
      throw new Error("❌ ERROR: Ayah 142 exists in database!");
    }

    console.log("✅ Ayah 142 does NOT exist.");

    console.log("");
    console.log("==========================================");
    console.log("🎉 FINAL SUCCESS");
    console.log("==========================================");

    console.log(`✅ Downloaded: ${verses.length}`);
    console.log(`✅ Inserted: ${inserted.insertedCount}`);
    console.log(`✅ Database: ${count}`);

    console.log("✅ Ayah 1");
    console.log("✅ Ayah 50");
    console.log("✅ Ayah 100");
    console.log("✅ Ayah 141");

    console.log("✅ Ayah 142+ NOT INSERTED");

    console.log("✅ FINAL RANGE: 1–141");

    console.log("==========================================");
  } catch (error) {
    console.error("");
    console.error("❌ ERROR:");
    console.error(error.message);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

main();
