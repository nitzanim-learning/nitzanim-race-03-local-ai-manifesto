export const budget = 5;
export const needs = Object.freeze([
  {id:'route', label:'מעבר פנוי וברור', hint:'חפשו קלף שעוזר להגיע לעמדה בלי לחסום את הדרך.'},
  {id:'info', label:'הסבר שאפשר לקרוא', hint:'חפשו קלף עם הסבר כתוב, לא רק הסבר בעל פה.'},
  {id:'reach', label:'גישה לחומרים', hint:'חפשו קלף שמקרב את החומרים לשפת השולחן.'},
]);
export const cards = Object.freeze([
  {id:'floor', title:'מסלול מסומן', cost:1, helps:['route'], detail:'מפנות מעבר ומסמנות את הדרך לעמדה בסרט על הרצפה.'},
  {id:'cards', title:'כרטיסי הסבר', cost:1, helps:['info'], detail:'מדפיסות הסבר קצר שאפשר לקרוא בלי להקשיב.'},
  {id:'table', title:'שולחן התנסות', cost:2, helps:['reach'], detail:'מקרבות את החומרים לשפת השולחן ומשאירות מקום להתקרב אליו.'},
  {id:'sign', title:'מעבר פנוי ושלט הסבר', cost:3, helps:['route','info'], detail:'מסדרות מעבר פנוי ותולות הסבר בגובה קריאה, בלי סרט על הרצפה.'},
  {id:'guide', title:'דף הסבר גדול', cost:2, helps:['info'], detail:'מניחות עותק גדול וברור של ההסבר שאפשר לקרוא במקום.'},
  {id:'seat', title:'פינת המתנה', cost:1, helps:[], detail:'מוסיפות כיסא בצד. הוא נעים לממתינות, אבל לא עונה על שלוש הדרישות.'},
]);
export function checkPlan(ids, stage = 0) {
  const chosen = cards.filter(card => ids.includes(card.id));
  const cost = chosen.reduce((total, card) => total + card.cost, 0);
  const blocked = stage === 1 && chosen.some(card => card.id === 'floor');
  const usable = chosen.filter(card => !(stage === 1 && card.id === 'floor'));
  const missing = needs.filter(need => !usable.some(card => card.helps.includes(need.id)));
  return {cost, blocked, missing, ok: cost <= budget && !blocked && missing.length === 0};
}

export const bonusBudget = 4;
export const bonusCards = Object.freeze([
  ...cards.filter(card => ['cards','table','sign'].includes(card.id)),
  {id:'arrow', title:'חץ על מעמד', cost:1, helps:['route'], detail:'מפנות מעבר ומציבות חץ בצדו, בלי להצמיד דבר לרצפה.'},
]);
export function checkBonus(ids) {
  const chosen = bonusCards.filter(card => ids.includes(card.id));
  const cost = chosen.reduce((total, card) => total + card.cost, 0);
  const missing = needs.filter(need => !chosen.some(card => card.helps.includes(need.id)));
  return {cost, missing, ok:cost <= bonusBudget && missing.length === 0};
}
