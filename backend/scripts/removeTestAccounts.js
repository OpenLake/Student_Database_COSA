// Lists the seeded test accounts. Pass --apply to delete them.
//   node scripts/removeTestAccounts.js
//   node scripts/removeTestAccounts.js --apply
require("dotenv").config();
const mongoose = require("mongoose");
const { User } = require("../models/schema");

// Exactly the password accounts that seed.js creates. A pattern such as
// "test_*" could also match a real person who registered.
const SEEDED_NAMES = [
  "test_president_gymkhana",
  "test_gensec_cult",
  "test_gensec_scitech",
  "test_gensec_sports",
  "test_gensec_acad",
  "test_cultural_club",
  "test_scitech_club",
  "test_sports_club",
  ...Array.from({ length: 10 }, (_, i) => `student${i + 1}`),
];

const SEEDED = {
  strategy: "local",
  username: { $in: SEEDED_NAMES.map((n) => `${n}@iitbhilai.ac.in`) },
};

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const users = await User.find(SEEDED).select("username role");
  users.forEach((u) => console.log(`${u.role}\t${u.username}`));
  console.log(`${users.length} seeded account(s) found.`);

  if (process.argv.includes("--apply")) {
    const { deletedCount } = await User.deleteMany(SEEDED);
    // Sessions of deleted accounts stop working on their own, because
    // deserializeUser no longer finds the user.
    console.log(`Deleted ${deletedCount} account(s).`);
  } else {
    console.log("Dry run. Re-run with --apply to delete them.");
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
