export interface DishTheme {
  name: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  bgBase: string;
  bgRadial: string;
  bgSecondary: string;
  glowColor: string;
  badgeBg: string;
}

export interface Dish {
  id: "burger" | "pizza" | "pasta" | "sushi" | "biryani" | "dessert";
  index: number;
  name: string;
  subtitle: string;
  category: string;
  price: number;
  prepTime: string;
  calories: string;
  image: string;
  shortDescription: string;
  fullDescription: string;
  ingredients: string[];
  allergens: string[];
  pairing: string;
  theme: DishTheme;
}

export const RESTAURANT_INFO = {
  name: "ROTONDA",
  tagline: "Taste the Elegance",
  eyebrow: "FINE DINING EXPERIENCE",
  heroLead:
    "A rotating journey of exquisite flavors, crafted for true food lovers.",
  address: "420 Aurelia Promenade, Suite 8, Downtown",
  hours: "Tue – Sun · 5:30 PM – 11:30 PM",
  phone: "+1 (555) 284-9100",
  email: "concierge@rotonda-dining.example",
  chefNote:
    "Every evening, six signature creations orbit our hand-turned ivory marble table—each served at peak temperature with balanced aromatics and culinary precision.",
};

export const DISHES: Dish[] = [
  {
    id: "burger",
    index: 0,
    name: "Wagyu Reserve Cheeseburger",
    subtitle: "Char-grilled prime beef on toasted brioche",
    category: "Signature Grill",
    price: 24.5,
    prepTime: "16 min",
    calories: "780 kcal",
    image: "/images/burger.png",
    shortDescription:
      "Dry-aged beef patty, aged sharp cheddar, crisp baby gem lettuce, heirloom tomato, and truffle aioli on warm sesame brioche.",
    fullDescription:
      "Seared over white oak embers for a caramelized crust and tender medium-rare center. Layered with 18-month aged golden cheddar, vine-ripened heirloom tomato, pickled shallots, and black truffle emulsion inside a butter-toasted sesame brioche bun.",
    ingredients: [
      "Dry-Aged Beef",
      "Aged Golden Cheddar",
      "Toasted Sesame Brioche",
      "Heirloom Tomato",
      "Baby Gem Lettuce",
      "Black Truffle Aioli",
    ],
    allergens: ["Gluten", "Dairy", "Egg", "Sesame"],
    pairing: "Smoked Old Fashioned or Oak-Aged Cabernet",
    theme: {
      name: "Golden Yellow",
      accent: "#E5A93B",
      accentSoft: "rgba(229, 169, 59, 0.22)",
      accentText: "#F7D07A",
      bgBase: "#161005",
      bgRadial: "#4A320A",
      bgSecondary: "#241907",
      glowColor: "rgba(229, 169, 59, 0.34)",
      badgeBg: "rgba(229, 169, 59, 0.16)",
    },
  },
  {
    id: "pizza",
    index: 1,
    name: "Artisanal Pepperoni Pizza",
    subtitle: "Wood-fired sourdough crust & San Marzano tomatoes",
    category: "Wood-Fired",
    price: 21.0,
    prepTime: "14 min",
    calories: "840 kcal",
    image: "/images/pizza.png",
    shortDescription:
      "72-hour fermented crust topped with crushed San Marzano tomato sauce, fior di latte mozzarella, crispy cup pepperoni, and sweet basil.",
    fullDescription:
      "Hand-stretched 72-hour cold-fermented dough baked at 850°F for an airy blistered cornicione. Finished with bright San Marzano tomato passata, fresh fior di latte, smoky natural-casing pepperoni cups, and cold-pressed Sicilian olive oil.",
    ingredients: [
      "72h Sourdough Crust",
      "San Marzano Tomato",
      "Fior di Latte Mozzarella",
      "Crisp Cup Pepperoni",
      "Fresh Sweet Basil",
      "Sicilian Olive Oil",
    ],
    allergens: ["Gluten", "Dairy"],
    pairing: "Chianti Classico Riserva or Blood Orange Negroni",
    theme: {
      name: "Tomato Red",
      accent: "#DC4437",
      accentSoft: "rgba(220, 68, 55, 0.24)",
      accentText: "#FF9B8E",
      bgBase: "#190605",
      bgRadial: "#5C120E",
      bgSecondary: "#2A0907",
      glowColor: "rgba(220, 68, 55, 0.36)",
      badgeBg: "rgba(220, 68, 55, 0.18)",
    },
  },
  {
    id: "pasta",
    index: 2,
    name: "Creamy Herb Penne Pasta",
    subtitle: "Velvety Parmigiano cream & roasted garlic confit",
    category: "Handmade Pasta",
    price: 22.5,
    prepTime: "15 min",
    calories: "710 kcal",
    image: "/images/pasta.png",
    shortDescription:
      "Bronze-die penne rigate folded into a silky Parmigiano-Reggiano cream reduction with garden basil, olive oil, and cracked black pepper.",
    fullDescription:
      "Al dente bronze-extruded penne tossed in a glossy emulsion of slow-simmered cream, 24-month Parmigiano-Reggiano, sweet roasted garlic confit, and fresh Tuscan herbs. Crowned with delicate herb oil and micro-basil leaves.",
    ingredients: [
      "Bronze-Die Penne",
      "24m Parmigiano-Reggiano",
      "Garlic Confit Cream",
      "Cold-Pressed Olive Oil",
      "Fresh Basil & Thyme",
      "Tellicherry Pepper",
    ],
    allergens: ["Gluten", "Dairy"],
    pairing: "Chilled Vermentino or Crisp Pinot Grigio",
    theme: {
      name: "Olive Green",
      accent: "#88A64E",
      accentSoft: "rgba(136, 166, 78, 0.24)",
      accentText: "#C1DA8A",
      bgBase: "#0D1307",
      bgRadial: "#2A3B14",
      bgSecondary: "#151F0B",
      glowColor: "rgba(136, 166, 78, 0.32)",
      badgeBg: "rgba(136, 166, 78, 0.18)",
    },
  },
  {
    id: "sushi",
    index: 3,
    name: "Imperial Sushi Platter",
    subtitle: "Chef's nigiri & uramaki selection on slate",
    category: "Raw Bar & Omakase",
    price: 34.0,
    prepTime: "18 min",
    calories: "540 kcal",
    image: "/images/sushi.png",
    shortDescription:
      "Line-caught Atlantic salmon, bluefin tuna nigiri, avocado uramaki, ikura pearls, and freshly grated wasabi with pickled ginger.",
    fullDescription:
      "Curated daily by our itamae using warm seasoned Koshihikari rice and line-caught sashimi-grade fish. Features seared salmon belly, ruby tuna nigiri, crisp cucumber-avocado maki, cured salmon roe, and house-aged tamari soy glaze.",
    ingredients: [
      "Sashimi Salmon & Tuna",
      "Koshihikari Sushi Rice",
      "Hass Avocado",
      "Ikura Roe Pearls",
      "Toasted Nori",
      "Fresh Grated Wasabi",
    ],
    allergens: ["Fish", "Soy", "Sesame"],
    pairing: "Junmai Daiginjo Sake or Yuzu Spritz",
    theme: {
      name: "Charcoal & Coral",
      accent: "#F26B5B",
      accentSoft: "rgba(242, 107, 91, 0.24)",
      accentText: "#FFA396",
      bgBase: "#0D1014",
      bgRadial: "#292329",
      bgSecondary: "#161A21",
      glowColor: "rgba(242, 107, 91, 0.30)",
      badgeBg: "rgba(242, 107, 91, 0.18)",
    },
  },
  {
    id: "biryani",
    index: 4,
    name: "Royal Saffron Chicken Biryani",
    subtitle: "Slow-steamed dum basmati & aromatic spices",
    category: "Heritage Hearth",
    price: 25.0,
    prepTime: "22 min",
    calories: "790 kcal",
    image: "/images/biryani.png",
    shortDescription:
      "Aged long-grain basmati rice layered with spiced tender chicken, Kashmiri saffron threads, caramelized onions, mint, and toasted cashews.",
    fullDescription:
      "Prepared in the classic sealed dum tradition so every grain of aged basmati absorbs saffron milk, rosewater, green cardamom, and bone-in marinated chicken juices. Garnished with crisp golden shallots, fresh cilantro, and roasted cashews.",
    ingredients: [
      "Aged Basmati Rice",
      "Kashmiri Saffron",
      "Marinated Free-Range Chicken",
      "Caramelized Shallots",
      "Mint & Cilantro",
      "Cardamom & Ghee",
    ],
    allergens: ["Dairy", "Tree Nuts"],
    pairing: "Cardamom Mango Lassi or Spiced Gewurztraminer",
    theme: {
      name: "Saffron",
      accent: "#EB961E",
      accentSoft: "rgba(235, 150, 30, 0.24)",
      accentText: "#FFD082",
      bgBase: "#170E04",
      bgRadial: "#522D07",
      bgSecondary: "#251606",
      glowColor: "rgba(235, 150, 30, 0.35)",
      badgeBg: "rgba(235, 150, 30, 0.18)",
    },
  },
  {
    id: "dessert",
    index: 5,
    name: "Molten Chocolate Lava Cake",
    subtitle: "70% Valrhona dark cacao with warm ganache center",
    category: "Patisserie Finale",
    price: 16.5,
    prepTime: "12 min",
    calories: "560 kcal",
    image: "/images/dessert.png",
    shortDescription:
      "Warm dark chocolate fondant cake with a flowing bittersweet ganache core, dusted in cacao and paired with fresh berries.",
    fullDescription:
      "Baked to order using 70% single-origin dark couverture chocolate so the delicate sponge shell gives way to a warm, velvety molten core. Finished with snow-dusted confectioners sugar, fresh berries, and mint.",
    ingredients: [
      "70% Dark Couverture",
      "Cultured Normandy Butter",
      "Warm Cacao Ganache",
      "Madagascar Vanilla",
      "Fresh Strawberries",
      "Mint Leaf",
    ],
    allergens: ["Gluten", "Dairy", "Egg"],
    pairing: "Single-Origin Espresso Martini or Vintage Tawny Port",
    theme: {
      name: "Chocolate Brown",
      accent: "#B87A4B",
      accentSoft: "rgba(184, 122, 75, 0.24)",
      accentText: "#E5B48D",
      bgBase: "#120A06",
      bgRadial: "#3E2213",
      bgSecondary: "#1E110A",
      glowColor: "rgba(184, 122, 75, 0.34)",
      badgeBg: "rgba(184, 122, 75, 0.18)",
    },
  },
];
