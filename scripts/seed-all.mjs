import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["admin", "user"], default: "user" },
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true, select: false },
    profilepic: { type: String },
    avatarKey: { type: String },
  },
  { timestamps: true }
);

const recipeSchema = new mongoose.Schema(
  {
    name: String,
    description: String,
    imagePath: String,
    ingredients: [{ name: String, amount: Number }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "AuthUser", required: true },
  },
  { timestamps: true }
);

const bookmarkSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "AuthUser", required: true },
    title: { type: String, required: true },
    link: { type: String, required: true },
    description: { type: String },
    category: { type: String },
    thumbnail: { type: String },
    favorite: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "AuthUser", required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "" },
    tags: { type: [String], default: [] },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const chatThreadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "AuthUser", required: true },
    title: { type: String, required: true, trim: true },
    lastMessageAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

const chatMessageSchema = new mongoose.Schema(
  {
    threadId: { type: mongoose.Schema.Types.ObjectId, ref: "ChatThread", required: true },
    sender: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "AuthUser", required: true },
    type: {
      type: String,
      enum: [
        "RECIPE_CREATED",
        "RECIPE_UPDATED",
        "RECIPE_DELETED",
        "BOOKMARK_CREATED",
        "BOOKMARK_DELETED",
        "NOTE_CREATED",
      ],
      required: true,
    },
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const AuthUser = mongoose.models.AuthUser || mongoose.model("AuthUser", userSchema);
const Recipe = mongoose.models.Recipe || mongoose.model("Recipe", recipeSchema);
const Bookmark = mongoose.models.Bookmark || mongoose.model("Bookmark", bookmarkSchema);
const Note = mongoose.models.Note || mongoose.model("Note", noteSchema);
const ChatThread = mongoose.models.ChatThread || mongoose.model("ChatThread", chatThreadSchema);
const ChatMessage = mongoose.models.ChatMessage || mongoose.model("ChatMessage", chatMessageSchema);
const ActivityLog = mongoose.models.ActivityLog || mongoose.model("ActivityLog", activityLogSchema);

async function ensureUser({ name, email, password, role, avatarKey }) {
  const hashedPassword = await bcrypt.hash(password, 10);
  const existing = await AuthUser.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.role = role;
    existing.password = hashedPassword;
    if (!existing.avatarKey) existing.avatarKey = avatarKey;
    await existing.save();
    return existing;
  }
  return AuthUser.create({
    name,
    email,
    password: hashedPassword,
    role,
    avatarKey,
  });
}

async function seedUserContent(user) {
  const seedRecipes = [
    {
      name: "Classic Margherita Pizza",
      description: "Crispy crust topped with fresh tomatoes, mozzarella, and basil.",
      imagePath: "https://picsum.photos/seed/margherita/600/400",
      ingredients: [
        { name: "Pizza Dough", amount: 1 },
        { name: "Tomato Sauce", amount: 2 },
        { name: "Mozzarella", amount: 1 },
      ],
    },
    {
      name: "Paneer Butter Masala",
      description: "Rich and creamy tomato-cashew gravy with soft paneer cubes.",
      imagePath: "https://picsum.photos/seed/paneer/600/400",
      ingredients: [
        { name: "Paneer", amount: 250 },
        { name: "Tomatoes", amount: 4 },
        { name: "Butter", amount: 2 },
      ],
    },
    {
      name: "Vegetable Fried Rice",
      description: "Quick stir-fried rice with crisp seasonal vegetables and soy sauce.",
      imagePath: "https://picsum.photos/seed/friedrice/600/400",
      ingredients: [
        { name: "Cooked Rice", amount: 3 },
        { name: "Mixed Veggies", amount: 2 },
        { name: "Soy Sauce", amount: 1 },
      ],
    },
    {
      name: "Tomato Basil Soup",
      description: "Warm roasted tomato soup finished with fresh basil leaves.",
      imagePath: "https://picsum.photos/seed/tomatosoup/600/400",
      ingredients: [
        { name: "Tomatoes", amount: 6 },
        { name: "Basil", amount: 1 },
        { name: "Garlic", amount: 3 },
      ],
    },
  ];

  let firstRecipe = null;
  let recipesInserted = 0;
  for (const r of seedRecipes) {
    let doc = await Recipe.findOne({ createdBy: user._id, name: r.name });
    if (!doc) {
      doc = await Recipe.create({ ...r, createdBy: user._id });
      recipesInserted++;
    }
    if (!firstRecipe) firstRecipe = doc;
  }

  const seedBookmarks = [
    {
      title: "Next.js Documentation",
      link: "https://nextjs.org/docs",
      description: "Official Next.js App Router and API documentation.",
      category: "Development",
      favorite: true,
    },
    {
      title: "MongoDB Mongoose Guide",
      link: "https://mongoosejs.com/docs/guide.html",
      description: "Schema design, queries, and indexing reference for Mongoose.",
      category: "Development",
      favorite: false,
    },
    {
      title: "Playwright Testing Docs",
      link: "https://playwright.dev/docs/intro",
      description: "End-to-end browser testing patterns and selectors.",
      category: "Testing",
      favorite: true,
    },
    {
      title: "MDN Web Accessibility",
      link: "https://developer.mozilla.org/en-US/docs/Web/Accessibility",
      description: "ARIA landmarks, keyboard navigation, and contrast guidelines.",
      category: "Design",
      favorite: false,
    },
  ];

  let firstBookmark = null;
  let bookmarksInserted = 0;
  for (const b of seedBookmarks) {
    let doc = await Bookmark.findOne({ createdBy: user._id, link: b.link });
    if (!doc) {
      doc = await Bookmark.create({ ...b, createdBy: user._id });
      bookmarksInserted++;
    }
    if (!firstBookmark) firstBookmark = doc;
  }

  const seedNotes = [
    {
      title: "Weekly Meal Prep Plan",
      content: "Prep Margherita Pizza dough on Sunday and soak chickpeas overnight.",
      tags: ["cooking", "planning"],
      pinned: true,
    },
    {
      title: "App Architecture Notes",
      content: "Session cookies use jose JWT verification in proxy.ts and API handlers.",
      tags: ["dev", "architecture"],
      pinned: false,
    },
    {
      title: "Reading List",
      content: "Review WCAG 2.1 contrast ratios and keyboard focus management.",
      tags: ["design", "accessibility"],
      pinned: false,
    },
  ];

  let firstNote = null;
  let notesInserted = 0;
  for (const n of seedNotes) {
    let doc = await Note.findOne({ userId: user._id, title: n.title });
    if (!doc) {
      doc = await Note.create({ ...n, userId: user._id });
      notesInserted++;
    }
    if (!firstNote) firstNote = doc;
  }

  let thread = await ChatThread.findOne({ userId: user._id, title: "Welcome Workspace Assistant" });
  let messagesInserted = 0;
  if (!thread) {
    thread = await ChatThread.create({
      userId: user._id,
      title: "Welcome Workspace Assistant",
      lastMessageAt: new Date(),
    });
    await ChatMessage.insertMany([
      {
        threadId: thread._id,
        sender: "user",
        text: "Show me what is in my workspace",
      },
      {
        threadId: thread._id,
        sender: "bot",
        text: "Your seeded recipes, bookmarks, and notes are ready to explore.",
      },
    ]);
    messagesInserted = 2;
  }

  const existingActivityCount = await ActivityLog.countDocuments({ userId: user._id });
  let activitiesInserted = 0;
  if (existingActivityCount === 0 && firstRecipe && firstBookmark && firstNote) {
    await ActivityLog.insertMany([
      {
        userId: user._id,
        type: "RECIPE_CREATED",
        entityType: "recipe",
        entityId: firstRecipe._id,
        metadata: { name: firstRecipe.name },
      },
      {
        userId: user._id,
        type: "BOOKMARK_CREATED",
        entityType: "bookmark",
        entityId: firstBookmark._id,
        metadata: { title: firstBookmark.title, link: firstBookmark.link },
      },
      {
        userId: user._id,
        type: "NOTE_CREATED",
        entityType: "note",
        entityId: firstNote._id,
        metadata: { title: firstNote.title },
      },
    ]);
    activitiesInserted = 3;
  }

  return { recipesInserted, bookmarksInserted, notesInserted, messagesInserted, activitiesInserted };
}

async function main() {
  const isTest = process.env.NODE_ENV === "test" || process.env.E2E_TEST_DB === "1";
  const mongoUri =
    isTest && process.env.MONGODB_TEST_CONNECTION_STRING
      ? process.env.MONGODB_TEST_CONNECTION_STRING
      : process.env.MONGODB_CONNECTION_STRING;
  if (!mongoUri) {
    throw new Error("MONGODB_CONNECTION_STRING is missing in environment.");
  }

  const dbName =
    isTest && !process.env.MONGODB_TEST_CONNECTION_STRING
      ? process.env.MONGODB_TEST_DB_NAME || "miscapp_test"
      : undefined;

  await mongoose.connect(mongoUri, dbName ? { dbName } : undefined);

  const adminUser = await ensureUser({
    name: "E2E Admin",
    email: "e2e.admin@example.com",
    password: "Admin!1234",
    role: "admin",
    avatarKey: "avatar-1",
  });

  const standardUser = await ensureUser({
    name: "E2E User",
    email: "e2e.user@example.com",
    password: "User!1234",
    role: "user",
    avatarKey: "avatar-2",
  });

  await ensureUser({
    name: "Alice Sample",
    email: "sample.alice@example.com",
    password: "User!1234",
    role: "user",
    avatarKey: "avatar-3",
  });

  await ensureUser({
    name: "Bob Sample",
    email: "sample.bob@example.com",
    password: "User!1234",
    role: "user",
    avatarKey: "avatar-4",
  });

  const userStats = await seedUserContent(standardUser);
  const adminStats = await seedUserContent(adminUser);

  console.log("Seed completed successfully:");
  console.log("  Admin user: e2e.admin@example.com (id:", adminUser._id.toString(), ")", adminStats);
  console.log("  Standard user: e2e.user@example.com (id:", standardUser._id.toString(), ")", userStats);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
