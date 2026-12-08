// Lists the seeded test accounts. Pass --apply to delete them.
//   node scripts/removeTestAccounts.js
//   node scripts/removeTestAccounts.js --apply
require("dotenv").config();
const mongoose = require("mongoose");
const { User } = require("../models/schema");

const SEEDED = {
  strategy: "local",
  username: /^(test_.+|student([1-9]|10))@iitbhilai\.ac\.in$/i,
};

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const users = await User.find(SEEDED).select("username role");
  users.forEach((u) => console.log(`${u.role}\t${u.username}`));
  console.log(`${users.length} seeded account(s) found.`);

  if (process.argv.includes("--apply")) {
    const { deletedCount } = await User.deleteMany(SEEDED);
    // Sign everyone out so no deleted account keeps a live session.
    await mongoose.connection.collection("sessions").deleteMany({});
    console.log(`Deleted ${deletedCount} account(s) and cleared sessions.`);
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
