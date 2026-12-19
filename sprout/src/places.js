// Approximate city centres used only for an offline nearest-region match.
const centres={
 North:[[28.61,77.21],[26.91,75.79],[26.85,80.95],[30.73,76.78],[31.63,74.87]],
 South:[[12.97,77.59],[13.08,80.27],[17.39,78.49],[9.93,76.27],[8.52,76.94],[11.01,76.96],[12.91,74.85],[17.69,83.22]],
 East:[[22.57,88.36],[25.59,85.14],[20.3,85.82],[23.34,85.31]],
 West:[[19.08,72.88],[18.52,73.86],[23.02,72.57],[15.49,73.83],[21.17,72.83]],
 Central:[[22.72,75.86],[23.26,77.41],[21.15,79.09],[21.25,81.63]],
 Northeast:[[26.14,91.74],[24.82,93.94],[25.57,91.88],[27.47,94.91]]
}
export const regions=Object.keys(centres)
export function nearest({latitude,longitude}){
 let best=150,region=''
 for(const [name,points] of Object.entries(centres)){
   for(const [lat,lon] of points){
     const km=111*Math.hypot(lat-latitude,(lon-longitude)*Math.cos(latitude*Math.PI/180))
     if(km<best){region=name;best=km}
   }
 }
 return region
}
export const localMeals=[
 ['North','Chole with roti','Lunch',455,18,75,9,14,'Chickpeas 150 g, 2 whole wheat rotis, tomato, onion, cumin, oil','Wheat,Gluten'],
 ['North','Aloo paratha','Breakfast',320,8,50,10,6,'1 whole wheat paratha, potato, coriander, chilli, oil','Wheat,Gluten'],
 ['South','Idli & sambar','Breakfast',310,11,57,4,7,'3 rice and urad dal idlis, 1 cup lentil sambar, carrot, mustard seeds, oil','Mustard'],
 ['South','Vegetable uttapam','Dinner',360,10,62,8,5,'2 rice and urad dal pancakes, onion, carrot, tomato, oil'],
 ['East','Ghugni','Snack',245,12,38,5,10,'1 bowl yellow peas, potato, mustard oil, onion, lime, chilli','Mustard'],
 ['East','Moong dal khichuri','Lunch',410,15,70,8,8,'1 bowl rice, mung beans, peas, cauliflower, mustard oil, turmeric','Mustard'],
 ['West','Kanda poha','Breakfast',330,8,52,10,5,'1 bowl flattened rice, onion, peanuts, mustard seeds, oil, lemon','Peanuts,Mustard'],
 ['West','Khaman dhokla','Snack',210,9,30,6,4,'4 pieces steamed chickpea flour cake, sugar, lemon, oil, mustard seeds','Mustard'],
 ['Central','Indori poha','Breakfast',355,9,55,11,6,'1 bowl flattened rice, chickpea sev, peanuts, onion, fennel, lemon, oil','Peanuts'],
 ['Central','Dal bafla','Dinner',510,19,82,12,11,'2 whole wheat baflas, 1 cup lentils, cumin, ghee','Wheat,Gluten,Milk'],
 ['Northeast','Vegetable thukpa','Dinner',345,11,57,8,6,'1 bowl wheat noodles, cabbage, carrot, ginger, soy sauce, oil','Wheat,Gluten,Soy'],
 ['Northeast','Assamese tenga','Lunch',425,30,49,12,4,'Fish 120 g, cooked rice 150 g, tomato, lemon, mustard oil','Fish,Mustard']
].map(([region,name,meal,kcal,protein,carbs,fat,fibre,ingredients,allergens=''],i)=>({
 region,name,meal,kcal,protein,carbs,fat,fibre,ingredients,allergens:allergens.split(',').filter(Boolean),
 diet:allergens.includes('Fish')?'Pescatarian':allergens.includes('Milk')?'Vegetarian':'Vegan',
 cuisine:'Indian',taste:'Savory',tag:region+' India',id:12+i
}))
