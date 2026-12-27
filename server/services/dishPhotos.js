// Photos of dishes: the main picture of each dish's Wikipedia article, with its credit.
const { findArticlePhotos } = require("./wikipedia");
const { findCredits } = require("./photoSearch");

// "Scone" is also a village and "Bangers" a car race, so the article must be about food.
const FOOD =
  /\b(food|dish|dishes|cuisine|bread|flatbread|pancake|crepe|soup|stew|curry|rice|noodles?|pasta|pizza|dumplings?|cakes?|dessert|sweets?|confection\w*|pastr(y|ies)|pies?|puddings?|snacks?|meal|breakfast|sandwich|salad|sauce|cheese|sausages?|meat|fish|seafood|chicken|beef|pork|lamb|mutton|kebabs?|skewers?|drink|beverage|tea|coffee|ice cream|biscuits?|cookies?|fritters?|doughnuts?|condiment|chutney|pickles?|baked|fried|grilled|delicacy|street food)\b/i;

// titles: Wikipedia article names -> Map: title -> { url, creditUrl, author, license }
const findDishPhotos = async (titles) => {
  const articles = await findArticlePhotos(titles);
  const usable = new Map([...articles].filter(([, { about }]) => FOOD.test(about)));
  const credits = await findCredits([...usable.values()].map(({ file }) => file));

  const photos = new Map();
  for (const [title, { url, file }] of usable) {
    const credit = credits.get(file);
    if (credit) {
      photos.set(title, {
        url,
        creditUrl: credit.pageUrl,
        author: credit.author,
        license: credit.license,
      });
    }
  }
  return photos;
};

module.exports = { findDishPhotos };
