// Used when the AI or the map can't be reached. Written by hand from general knowledge:
// costs are rough (INR per person per day, simple room included), so the page asks people
// to check timings and entry fees. area is used to reject photos of a namesake elsewhere.
// Same fields as an AI answer, see subPlaceSchema.
module.exports = {
  kerala: {
    name: "Kerala",
    area: { south: 8.1, north: 12.9, west: 74.8, east: 77.5 },
    subPlaces: [
      {
        name: "Munnar",
        category: "nature",
        vibe: "Cool hills covered in tea gardens",
        highlights: ["Tea gardens", "Eravikulam National Park", "Mattupetty Dam"],
        avgDailyCost: 3000,
        recommendedDays: 2,
        bestSeason: "Sep to Mar",
        tags: ["family", "couples"]
      },
      {
        name: "Wayanad",
        category: "nature",
        vibe: "Forests, caves and quiet farm stays",
        highlights: ["Edakkal Caves", "Banasura Sagar Dam", "Pookode Lake"],
        avgDailyCost: 2800,
        recommendedDays: 2,
        bestSeason: "Oct to May",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Vagamon",
        category: "nature",
        vibe: "Rolling meadows and pine woods, with few crowds",
        highlights: ["Vagamon Meadows", "Pine forest", "Kurisumala"],
        avgDailyCost: 2200,
        recommendedDays: 1,
        bestSeason: "Sep to Mar",
        tags: ["solo", "couples"]
      },
      {
        name: "Athirappilly Falls",
        category: "nature",
        vibe: "Wide, loud waterfall in thick forest",
        highlights: ["Athirappilly Falls", "Vazhachal Falls"],
        avgDailyCost: 2200,
        recommendedDays: 1,
        bestSeason: "Jun to Jan",
        tags: ["family", "couples", "monsoon"]
      },
      {
        name: "Alleppey",
        category: "water",
        vibe: "Slow days on canals and houseboats",
        highlights: ["Houseboat cruise", "Alappuzha Beach", "Village canals"],
        avgDailyCost: 4000,
        recommendedDays: 1,
        bestSeason: "Nov to Feb",
        tags: ["family", "couples"]
      },
      {
        name: "Kumarakom",
        category: "water",
        vibe: "Calm lakeside village with rich birdlife",
        highlights: ["Vembanad Lake", "Kumarakom Bird Sanctuary"],
        avgDailyCost: 4500,
        recommendedDays: 1,
        bestSeason: "Nov to Feb",
        tags: ["family", "couples"]
      },
      {
        name: "Varkala",
        category: "water",
        vibe: "Red cliffs, cafes and surf below",
        highlights: ["Varkala Cliff", "Papanasam Beach", "Janardanaswamy Temple"],
        avgDailyCost: 2500,
        recommendedDays: 2,
        bestSeason: "Oct to Mar",
        tags: ["solo", "couples"]
      },
      {
        name: "Kovalam",
        category: "water",
        vibe: "Easy beach days beside a lighthouse",
        highlights: ["Lighthouse Beach", "Hawa Beach"],
        avgDailyCost: 3000,
        recommendedDays: 1,
        bestSeason: "Oct to Mar",
        tags: ["family", "couples"]
      },
      {
        name: "Fort Kochi",
        category: "culture",
        vibe: "Old port streets, art and sea breeze",
        highlights: ["Chinese fishing nets", "Mattancherry Palace", "St. Francis Church"],
        avgDailyCost: 2800,
        recommendedDays: 2,
        bestSeason: "Oct to Mar",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Thekkady",
        category: "culture",
        vibe: "Spice gardens at the edge of a wildlife reserve",
        highlights: ["Periyar Lake boat ride", "Spice gardens"],
        avgDailyCost: 3000,
        recommendedDays: 1,
        bestSeason: "Oct to Mar",
        tags: ["family", "couples"]
      }
    ]
  },
  goa: {
    name: "Goa",
    area: { south: 14.8, north: 15.9, west: 73.6, east: 74.4 },
    subPlaces: [
      {
        name: "Baga",
        category: "water",
        vibe: "Busy beach with water sports and nightlife",
        highlights: ["Baga Beach", "Water sports", "Tito's Lane"],
        avgDailyCost: 3500,
        recommendedDays: 2,
        bestSeason: "Nov to Feb",
        tags: ["solo", "couples"]
      },
      {
        name: "Anjuna",
        category: "water",
        vibe: "Rocky shore, cafes and a famous flea market",
        highlights: ["Anjuna Beach", "Flea market", "Chapora Fort"],
        avgDailyCost: 3000,
        recommendedDays: 1,
        bestSeason: "Nov to Feb",
        tags: ["solo", "couples"]
      },
      {
        name: "Palolem Beach",
        category: "water",
        vibe: "Curved, calm bay in the quieter south",
        highlights: ["Palolem Beach", "Butterfly Beach boat trip"],
        avgDailyCost: 3000,
        recommendedDays: 2,
        bestSeason: "Nov to Mar",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Old Goa",
        category: "culture",
        vibe: "Grand churches from the Portuguese era",
        highlights: ["Basilica of Bom Jesus", "Se Cathedral"],
        avgDailyCost: 2200,
        recommendedDays: 1,
        bestSeason: "All year",
        tags: ["family", "solo", "couples", "monsoon"]
      },
      {
        name: "Fort Aguada",
        category: "culture",
        vibe: "Sea fort with a lighthouse and wide views",
        highlights: ["Fort Aguada", "Sinquerim Beach"],
        avgDailyCost: 2800,
        recommendedDays: 1,
        bestSeason: "Oct to Mar",
        tags: ["family", "couples"]
      },
      {
        name: "Panaji",
        category: "city",
        vibe: "Colourful lanes, bakeries and river walks",
        highlights: ["Fontainhas", "Mandovi River", "Church of Our Lady"],
        avgDailyCost: 2800,
        recommendedDays: 1,
        bestSeason: "All year",
        tags: ["family", "solo", "couples", "monsoon"]
      },
      {
        name: "Dudhsagar Falls",
        category: "nature",
        vibe: "Four-tier waterfall deep in the forest",
        highlights: ["Dudhsagar Falls", "Spice farm lunch"],
        avgDailyCost: 3000,
        recommendedDays: 1,
        bestSeason: "Oct to Jan",
        tags: ["family", "couples"]
      }
    ]
  },
  rajasthan: {
    name: "Rajasthan",
    area: { south: 23, north: 30.3, west: 69.4, east: 78.4 },
    subPlaces: [
      {
        name: "Jaipur",
        category: "culture",
        vibe: "Pink old city with forts all around",
        highlights: ["Amber Fort", "Hawa Mahal", "City Palace"],
        avgDailyCost: 2800,
        recommendedDays: 2,
        bestSeason: "Oct to Mar",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Udaipur",
        category: "water",
        vibe: "Palaces reflected in still lakes",
        highlights: ["Lake Pichola", "City Palace", "Jagdish Temple"],
        avgDailyCost: 3200,
        recommendedDays: 2,
        bestSeason: "Oct to Mar",
        tags: ["family", "couples", "monsoon"]
      },
      {
        name: "Jodhpur",
        category: "culture",
        vibe: "Blue houses below a towering fort",
        highlights: ["Mehrangarh Fort", "Clock Tower market", "Toorji Stepwell"],
        avgDailyCost: 2500,
        recommendedDays: 1,
        bestSeason: "Oct to Mar",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Jaisalmer",
        category: "culture",
        vibe: "Golden fort town at the edge of the desert",
        highlights: ["Jaisalmer Fort", "Sam Sand Dunes", "Patwon Ki Haveli"],
        avgDailyCost: 2800,
        recommendedDays: 2,
        bestSeason: "Oct to Mar",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Pushkar",
        category: "culture",
        vibe: "Small holy town around a lake",
        highlights: ["Pushkar Lake", "Brahma Temple"],
        avgDailyCost: 1800,
        recommendedDays: 1,
        bestSeason: "Oct to Mar",
        tags: ["family", "solo"]
      },
      {
        name: "Mount Abu",
        category: "nature",
        vibe: "The only hill station in the state",
        highlights: ["Dilwara Temples", "Nakki Lake", "Guru Shikhar"],
        avgDailyCost: 2500,
        recommendedDays: 2,
        bestSeason: "All year",
        tags: ["family", "couples", "monsoon"]
      },
      {
        name: "Ranthambore National Park",
        category: "nature",
        vibe: "Tiger safaris around an old fort",
        highlights: ["Jeep safari", "Ranthambore Fort"],
        avgDailyCost: 5000,
        recommendedDays: 1,
        bestSeason: "Oct to Jun",
        tags: ["family", "couples"]
      }
    ]
  },
  "himachal-pradesh": {
    name: "Himachal Pradesh",
    area: { south: 30.3, north: 33.3, west: 75.5, east: 79.1 },
    subPlaces: [
      {
        name: "Shimla",
        category: "city",
        vibe: "Colonial hill town with a lively ridge",
        highlights: ["The Ridge", "Mall Road", "Jakhu Temple"],
        avgDailyCost: 2800,
        recommendedDays: 2,
        bestSeason: "Mar to Jun",
        tags: ["family", "couples"]
      },
      {
        name: "Manali",
        category: "nature",
        vibe: "Pine valleys with snow close by",
        highlights: ["Solang Valley", "Hadimba Temple", "Old Manali"],
        avgDailyCost: 2800,
        recommendedDays: 3,
        bestSeason: "Mar to Jun",
        tags: ["family", "solo", "couples"]
      },
      {
        name: "Dharamshala",
        category: "culture",
        vibe: "Tibetan culture below snowy peaks",
        highlights: ["McLeod Ganj", "Namgyal Monastery", "Triund trek"],
        avgDailyCost: 2200,
        recommendedDays: 2,
        bestSeason: "Mar to Jun",
        tags: ["solo", "couples"]
      },
      {
        name: "Spiti Valley",
        category: "nature",
        vibe: "High, bare mountains and old monasteries",
        highlights: ["Key Monastery", "Chandratal Lake", "Kibber"],
        avgDailyCost: 3000,
        recommendedDays: 5,
        bestSeason: "Jun to Sep",
        tags: ["solo"]
      },
      {
        name: "Dalhousie",
        category: "nature",
        vibe: "Quiet old hill station near green meadows",
        highlights: ["Khajjiar", "Kalatop Sanctuary"],
        avgDailyCost: 2500,
        recommendedDays: 2,
        bestSeason: "Mar to Jun",
        tags: ["family", "couples"]
      },
      {
        name: "Kasol",
        category: "water",
        vibe: "Riverside village and trekking base",
        highlights: ["Parvati River", "Manikaran", "Chalal walk"],
        avgDailyCost: 1800,
        recommendedDays: 2,
        bestSeason: "Mar to Jun",
        tags: ["solo"]
      }
    ]
  }
};
