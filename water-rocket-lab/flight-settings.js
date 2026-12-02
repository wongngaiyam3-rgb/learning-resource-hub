export const defaults = {water: 35, angle: 45, mass: 100, drag: 'medium', nozzle: 'standard'};
export const dragLabels = {low: '低', medium: '中', high: '高'};
export const nozzleLabels = {narrow: '小', standard: '中', wide: '大'};
export const modelVersion = 2;

export const flightModes = {
  water: {name: '探究水量', prompt: '只改水量。哪次飛得最遠？'},
  angle: {name: '探究角度', prompt: '只改角度。飛得較高的一次，也飛得較遠嗎？'},
  mass: {name: '探究瓶身重量', prompt: '只改空瓶重量。用同樣多的水，哪個瓶身飛得較遠？'},
  drag: {name: '探究尾翼阻力', prompt: '只改尾翼阻力。空氣阻力變大時，落點有甚麼變化？'},
  nozzle: {name: '探究噴嘴口徑', prompt: '只改噴嘴口徑。哪次噴水時間較長？落點離起點有多遠？'},
  free: {name: '自由挑戰', prompt: '同時調校多項設定，嘗試挑戰最遠紀錄。'},
};
