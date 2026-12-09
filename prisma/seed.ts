import { PrismaClient } from "@prisma/client";
import { scoreMatch } from "../src/lib/matching";
import { createLocalEmbedding } from "../src/lib/ai";

const prisma = new PrismaClient();

const now = Date.now();
const items = [
  {
    caseId: "CASE-409",
    status: "lost",
    category: "Accessories",
    title: "Canvas daypack",
    description: "Olive canvas backpack with leather zipper pulls, lost near the north library entrance.",
    brand: "Topo Designs",
    color: "Olive green",
    distinctMarks: "Small mountain patch on the front pocket",
    hiddenDetails: JSON.stringify(["A tiny brass key is clipped inside the top pocket", "The left strap has a repaired stitch in orange thread", "A blue notebook is inside the main compartment"]),
    imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4275,
    longitude: -122.1697,
    location: "Green Library · North entrance",
    occurredAt: new Date(now - 1000 * 60 * 60 * 18),
    contactEmail: "alex.morgan@example.edu",
  },
  {
    caseId: "CASE-410",
    status: "found",
    category: "Accessories",
    title: "Green canvas backpack",
    description: "Olive canvas daypack found on the bench just outside Green Library, with leather zipper pulls.",
    brand: "Topo Designs",
    color: "Olive green",
    distinctMarks: "Mountain logo patch on the front pocket",
    hiddenDetails: JSON.stringify(["A small brass key is clipped inside the top pocket", "Orange repair thread on the left shoulder strap", "Blue notebook in the main compartment"]),
    imageUrl: "https://images.unsplash.com/photo-1622560480654-d96214fdc887?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4278,
    longitude: -122.1695,
    location: "Green Library · West steps",
    occurredAt: new Date(now - 1000 * 60 * 60 * 15),
    contactEmail: "finder.lee@example.edu",
  },
  {
    caseId: "CASE-411",
    status: "lost",
    category: "Electronics",
    title: "Wireless headphones",
    description: "Matte black over-ear headphones misplaced in the engineering quad.",
    brand: "Sony",
    color: "Black",
    distinctMarks: "Small silver star sticker on the right ear cup",
    hiddenDetails: JSON.stringify(["The carrying case has a purple carabiner", "A small silver star sticker is on the right ear cup", "Name label inside reads Jamie"]),
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4272,
    longitude: -122.1732,
    location: "Engineering Quad · East lawn",
    occurredAt: new Date(now - 1000 * 60 * 60 * 27),
    contactEmail: "jamie.chen@example.edu",
  },
  {
    caseId: "CASE-412",
    status: "found",
    category: "Electronics",
    title: "Black over-ear headphones",
    description: "Sony wireless headphones found beside the fountain at the engineering quad.",
    brand: "Sony",
    color: "Matte black",
    distinctMarks: "Silver star on the right ear cup",
    hiddenDetails: JSON.stringify(["Purple carabiner attached to the case", "Silver star decal on the right ear cup", "Jamie written on the inside label"]),
    imageUrl: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4274,
    longitude: -122.1735,
    location: "Engineering Quad · Fountain",
    occurredAt: new Date(now - 1000 * 60 * 60 * 24),
    contactEmail: "campus.finds@example.edu",
  },
  {
    caseId: "CASE-413",
    status: "found",
    category: "Drinkware",
    title: "Insulated travel mug",
    description: "Navy stainless travel cup left in the student union lounge.",
    brand: "Fellow",
    color: "Navy",
    distinctMarks: "White crescent sticker near the base",
    hiddenDetails: JSON.stringify(["A white crescent sticker is near the base", "The lid has a small chip on its underside", "There is a tea bag in the side pocket of the sleeve"]),
    imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4248,
    longitude: -122.1701,
    location: "Student Union · West lounge",
    occurredAt: new Date(now - 1000 * 60 * 60 * 9),
    contactEmail: "campus.finds@example.edu",
  },
  {
    caseId: "CASE-414",
    status: "lost",
    category: "Accessories",
    title: "Leather card holder",
    description: "Brown leather card wallet lost somewhere between the cafe and lecture hall.",
    brand: "Bellroy",
    color: "Chestnut brown",
    distinctMarks: "Pressed initials A.M. on inside flap",
    hiddenDetails: JSON.stringify(["A faded transit card is in the rear slot", "Initials A.M. are pressed inside the flap", "The front pocket contains a folded receipt"]),
    imageUrl: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4252,
    longitude: -122.1713,
    location: "Old Union · Main corridor",
    occurredAt: new Date(now - 1000 * 60 * 60 * 5),
    contactEmail: "avery.morgan@example.edu",
  },
  {
    caseId: "CASE-415",
    status: "found",
    category: "Keys",
    title: "Set of brass keys",
    description: "Three brass keys and a small red fob found by the bicycle racks.",
    brand: null,
    color: "Brass and red",
    distinctMarks: "Red enamel bicycle-shaped keychain",
    hiddenDetails: JSON.stringify(["The red fob is shaped like a bicycle", "Three keys are on the ring", "One key has a blue plastic cap"]),
    imageUrl: "https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=960&q=85",
    latitude: 37.4261,
    longitude: -122.1681,
    location: "Main Quad · Bike racks",
    occurredAt: new Date(now - 1000 * 60 * 60 * 3),
    contactEmail: "campus.finds@example.edu",
  },
];

async function main() {
  for (const item of items) {
    const embedding = createLocalEmbedding([
      item.title,
      item.description,
      item.category,
      item.brand ?? "",
      item.color ?? "",
      item.distinctMarks ?? "",
    ].join(" "));
    await prisma.item.upsert({
      where: { caseId: item.caseId },
      update: { ...item, aiEmbedding: JSON.stringify(embedding.values), embeddingModel: embedding.model },
      create: { ...item, aiEmbedding: JSON.stringify(embedding.values), embeddingModel: embedding.model },
    });
  }
  for (const [lostCaseId, foundCaseId, scores] of [
    ["CASE-409", "CASE-410", { imageScore: 94, textScore: 93, locationTimeScore: 96, overallScore: 94 }],
    ["CASE-411", "CASE-412", { imageScore: 89, textScore: 92, locationTimeScore: 94, overallScore: 91 }],
  ] as const) {
    const lostItem = await prisma.item.findUniqueOrThrow({ where: { caseId: lostCaseId } });
    const foundItem = await prisma.item.findUniqueOrThrow({ where: { caseId: foundCaseId } });
    const computed = scoreMatch(lostItem, foundItem);
    await prisma.match.upsert({
      where: { lostItemId_foundItemId: { lostItemId: lostItem.id, foundItemId: foundItem.id } },
      update: scores,
      create: { lostItemId: lostItem.id, foundItemId: foundItem.id, ...computed, ...scores },
    });
  }
  await prisma.notification.upsert({
    where: { id: "seed-match-alert" },
    update: {},
    create: {
      id: "seed-match-alert",
      title: "Strong match detected",
      body: "CASE-409 has a 94% potential match near Green Library.",
    },
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
