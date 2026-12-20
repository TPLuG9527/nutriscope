import type { FoodItem } from '@wholefood/core';

import img01 from '../assets/foods/01-poultry-breast.png';
import img02 from '../assets/foods/02-red-meat-lean.png';
import img03 from '../assets/foods/03-salmon-fillet.png';
import img04 from '../assets/foods/04-white-fish.png';
import img05 from '../assets/foods/05-shrimp-shellfish.png';
import img06 from '../assets/foods/06-bivalve-oyster.png';
import img07 from '../assets/foods/07-whole-egg.png';
import img08 from '../assets/foods/08-milk-yogurt.png';
import img09 from '../assets/foods/09-natural-cheese.png';
import img10 from '../assets/foods/10-crucifer-broccoli.png';
import img11 from '../assets/foods/11-leafy-greens.png';
import img12 from '../assets/foods/12-fruiting-veg-tomato.png';
import img13 from '../assets/foods/13-root-allium-veg.png';
import img14 from '../assets/foods/14-mushroom-fungi.png';
import img15 from '../assets/foods/15-seaweed-kelp.png';
import img16 from '../assets/foods/16-avocado-halved.png';
import img17 from '../assets/foods/17-berries-cherry.png';
import img18 from '../assets/foods/18-orchard-citrus-fruit.png';
import img19 from '../assets/foods/19-tuber-sweet-potato.png';
import img20 from '../assets/foods/20-whole-grain-rice.png';
import img21 from '../assets/foods/21-rolled-oats.png';
import img22 from '../assets/foods/22-tofu-edamame.png';
import img23 from '../assets/foods/23-legumes-beans.png';
import img24 from '../assets/foods/24-tree-nuts.png';
import img25 from '../assets/foods/25-mineral-seeds.png';
import img26 from '../assets/foods/26-natural-olive-oil.png';
import img27 from '../assets/foods/27-botanical-spices.png';

export type FoodArchetypeId =
  | '01-poultry-breast'
  | '02-red-meat-lean'
  | '03-salmon-fillet'
  | '04-white-fish'
  | '05-shrimp-shellfish'
  | '06-bivalve-oyster'
  | '07-whole-egg'
  | '08-milk-yogurt'
  | '09-natural-cheese'
  | '10-crucifer-broccoli'
  | '11-leafy-greens'
  | '12-fruiting-veg-tomato'
  | '13-root-allium-veg'
  | '14-mushroom-fungi'
  | '15-seaweed-kelp'
  | '16-avocado-halved'
  | '17-berries-cherry'
  | '18-orchard-citrus-fruit'
  | '19-tuber-sweet-potato'
  | '20-whole-grain-rice'
  | '21-rolled-oats'
  | '22-tofu-edamame'
  | '23-legumes-beans'
  | '24-tree-nuts'
  | '25-mineral-seeds'
  | '26-natural-olive-oil'
  | '27-botanical-spices';

export const FOOD_ARCHETYPE_IMAGES: Record<FoodArchetypeId, string> = {
  '01-poultry-breast': img01,
  '02-red-meat-lean': img02,
  '03-salmon-fillet': img03,
  '04-white-fish': img04,
  '05-shrimp-shellfish': img05,
  '06-bivalve-oyster': img06,
  '07-whole-egg': img07,
  '08-milk-yogurt': img08,
  '09-natural-cheese': img09,
  '10-crucifer-broccoli': img10,
  '11-leafy-greens': img11,
  '12-fruiting-veg-tomato': img12,
  '13-root-allium-veg': img13,
  '14-mushroom-fungi': img14,
  '15-seaweed-kelp': img15,
  '16-avocado-halved': img16,
  '17-berries-cherry': img17,
  '18-orchard-citrus-fruit': img18,
  '19-tuber-sweet-potato': img19,
  '20-whole-grain-rice': img20,
  '21-rolled-oats': img21,
  '22-tofu-edamame': img22,
  '23-legumes-beans': img23,
  '24-tree-nuts': img24,
  '25-mineral-seeds': img25,
  '26-natural-olive-oil': img26,
  '27-botanical-spices': img27,
};

/**
 * Deterministic 100%-coverage mapper (Carbon v2 spec L638-L652).
 * Word-boundary regex prevents false positives (e.g. "groats" vs "oat").
 */
export function resolveFoodArchetype(
  food: Pick<FoodItem, 'category' | 'name_zh' | 'name_en'>,
): FoodArchetypeId {
  const zh = food.name_zh ?? '';
  const en = (food.name_en ?? '').toLowerCase();

  switch (food.category) {
    case 'poultry':
      return '01-poultry-breast';
    case 'meat':
      return '02-red-meat-lean';
    case 'seafood':
      if (/虾|蟹/.test(zh) || /\b(shrimp|prawn|crab|lobster|crayfish)\b/.test(en)) {
        return '05-shrimp-shellfish';
      }
      if (
        /蚝|牡蛎|蛤|贝|鲍|螺|鱿|墨鱼|章鱼/.test(zh) ||
        /\b(oyster|clam|mussel|scallop|abalone|squid|octopus|cuttlefish|whelk)\b/.test(en)
      ) {
        return '06-bivalve-oyster';
      }
      if (
        /三文鱼|鲑|鳟|金枪鱼|鲭|青花鱼|沙丁|鲱|鳀|秋刀|鱼籽/.test(zh) ||
        /\b(salmon|trout|tuna|mackerel|sardine|herring|anchovy|anchovies|roe)\b/.test(en)
      ) {
        return '03-salmon-fillet';
      }
      return '04-white-fish';
    case 'eggs_dairy':
      if (/蛋/.test(zh) || /\begg/.test(en)) return '07-whole-egg';
      if (/奶酪|芝士/.test(zh) || /\bcheese\b/.test(en)) return '09-natural-cheese';
      return '08-milk-yogurt';
    case 'fungi_algae':
      if (
        /海带|紫菜|裙带|海藻|螺旋藻|琼脂/.test(zh) ||
        /\b(kelp|wakame|nori|laver|seaweed|spirulina|agar|algae|moss)\b/.test(en)
      ) {
        return '15-seaweed-kelp';
      }
      return '14-mushroom-fungi';
    case 'vegetables':
      if (
        /小白菜|大白菜|娃娃菜|菜心|油菜|菠菜|苋菜|生菜|芥菜|芥兰|叶|苗|芽|笋|芹/.test(zh) ||
        /\b(spinach|pak-choi|bok-choy|lettuce|greens|sprouts|asparagus|celery|bamboo)\b/.test(en)
      ) {
        return '11-leafy-greens';
      }
      if (
        /西兰花|花椰菜|菜花|卷心菜|包菜|圆白菜|紫甘蓝|抱子甘蓝|羽衣甘蓝|苤蓝/.test(zh) ||
        /\b(broccoli|cauliflower|brussels|kohlrabi|kale)\b/.test(en)
      ) {
        return '10-crucifer-broccoli';
      }
      if (
        /胡萝卜|萝卜|红菜头|甜菜根|芜菁|洋葱|蒜|葱|韭/.test(zh) ||
        /\b(carrot|radish|turnip|beet|onion|garlic|leek|shallot)\b/.test(en)
      ) {
        return '13-root-allium-veg';
      }
      if (/西红柿|番茄|椒|黄瓜|茄|南瓜|西葫芦|瓜|秋葵|玉米|朝鲜蓟/.test(zh)) {
        return '12-fruiting-veg-tomato';
      }
      return '11-leafy-greens';
    case 'fruits':
      if (/牛油果|鳄梨|橄榄/.test(zh) || /\b(avocado|olive)\b/.test(en)) {
        return '16-avocado-halved';
      }
      if (
        /莓|樱桃|车厘子|葡萄|提子|石榴|桑葚|黑加仑/.test(zh) ||
        /\b(berry|berries|blueberry|strawberry|blackberry|raspberry|cranberry|cherry|currant|grape|raisin|pomegranate)\b/.test(en)
      ) {
        return '17-berries-cherry';
      }
      return '18-orchard-citrus-fruit';
    case 'tubers':
      return '19-tuber-sweet-potato';
    case 'grains':
      if (/燕麦/.test(zh) || /\boat(s|meal)?\b/.test(en)) return '21-rolled-oats';
      return '20-whole-grain-rice';
    case 'legumes':
      if (
        /豆腐|毛豆|豆浆|纳豆|天贝|味噌|豆渣/.test(zh) ||
        /\b(tofu|edamame|soymilk|soy milk|tempeh|natto|miso|okara)\b/.test(en)
      ) {
        return '22-tofu-edamame';
      }
      if (/花生/.test(zh) || /\bpeanut/.test(en)) return '25-mineral-seeds';
      return '23-legumes-beans';
    case 'nuts_seeds':
      if (
        /籽|芝麻|南瓜子|葵花子|奇亚|亚麻|火麻|花生/.test(zh) ||
        /\b(seed|seeds|chia|flax|flaxseed|sesame|pumpkin|sunflower|hemp|peanut)\b/.test(en)
      ) {
        return '25-mineral-seeds';
      }
      return '24-tree-nuts';
    case 'oils_fats':
      return '26-natural-olive-oil';
    case 'herbs_spices':
      return '27-botanical-spices';
    default:
      return '11-leafy-greens';
  }
}

export function getFoodThumbSrc(
  food: Pick<FoodItem, 'category' | 'name_zh' | 'name_en'>,
): string {
  return FOOD_ARCHETYPE_IMAGES[resolveFoodArchetype(food)];
}
