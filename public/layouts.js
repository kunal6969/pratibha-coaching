// Each portrait uses [photo, centre X, centre Y, width, height, tilt, optional crop alignment].
const photos={
  hills:'Before training, in the hills', home:'An early family photograph', gym:'Flexing after a gym session',
  family:'With my two sons', champion:'Representing India on stage', world:'World Championships, 2023',
  ropes:'Training with battle ropes',podium:'On the podium'
};
const layouts={
 A:{name:'Then and now', mirror:[200,147,69,126], frames:[
 ['hills',74,104,112,160,-9],['family',326,104,112,160,9],['home',126,194,108,158,6],['gym',274,194,108,158,-6]]},
 B:{name:'In the gym',mirror:[238,145,119,139], frames:[
 ['hills',78,102,99,148,-8],['home',116,192,104,159,5],['gym',266,139,164,236,-2],['family',335,220,84,132,8]]},
 C:{name:'From home to the stage',mirror:[200,146,96,137],frames:[
 ['hills',44,116,72,112,-10],['home',76,177,81,122,-5],['family',354,113,76,119,8],['champion',318,177,88,137,5],['gym',200,147,142,222,0]]},
 D:{name:'Around the mirror',mirror:[200,147,95,139],frames:[
 ['hills',100,78,92,132,-10],['family',300,78,92,132,10],['home',105,220,95,132,8],['gym',295,220,95,132,-8]]}
};
if(typeof module!=='undefined') module.exports={photos,layouts};
