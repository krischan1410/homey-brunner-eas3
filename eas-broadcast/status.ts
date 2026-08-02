export type Stage = 'door_open' | 'stage_1' | 'stage_2' | 'embers' | 'end' | 'glow' | 'rest' | 'off';
export type StokeHint = 'Off' | 'Flags' | 'Beep' | 'Arrow'| 'Noisy';

export interface Status {
  extendedBurnOff: boolean;
  eco: boolean;
  displayLightness: number;
  buzzer: number;
  stokeHint: StokeHint;
  refillNow: boolean;
  dros: boolean;
  version: string;
  verp: string;
  temperature: number;
  burnOffStage: Stage;
  doorOpen: boolean;
  stoveType: string;
  ipAddress: string;
}

export const defaultStatus = {
  temperature: 18,
  refillNow: false,
  doorOpen: false,
} as Status;

const getStage = (value: string): Stage => {
  switch (value) {
    case '0': return 'door_open';
    case '1': return 'stage_1';
    case '2': return 'stage_2';
    case '3': return 'embers';
    case '4': return 'end';
    case '5': return 'glow';
    case '6': return 'rest';
    default: return 'off';
  }
};

const getStokeHint = (value: string): StokeHint => {
  switch (value) {
    case '1': return 'Flags';
    case '2': return 'Beep';
    case '3': return 'Arrow';
    case '4': return 'Noisy';
    default: return 'Off';
  }
};

const getStoveType = (value: string): string => {
  switch (value) {
    case '1': return 'HKD 2, HKD 2.2, HKD 2.2 k SK, HKD 2.6 k SK';
    case '2': return 'HKD 4, HKD 4.1';
    case '3': return 'HKD 5, HKD 5.1';
    case '4': return 'HKD 6, HKD 6.1, HKD 2.6';
    case '5': return 'B4';
    case '6': return 'B5, B6';
    case '7': return 'HWM';
    case '8': return 'HKD 4sk, HKD 4w';
    case '9': return 'Kamin-Kessel, Eck';
    case '10': return 'RF 55, RF 55.1';
    case '11': return 'RF 66, RF 66.1';
    case '12': return 'Kompakt-Kamin';
    case '13': return 'Stil-Kamin';
    case '14': return 'Eck-Kamin';
    case '15': return '180° Kamin';
    case '16': return 'Grundofen';
    case '17': return 'HF 5';
    case '18': return 'HF 7';
    case '19': return 'HF10 / HF10w / HFG10 / HWM-HF10';
    case '20': return 'HF15, HF 15w, HFG15';
    case '21': return 'HF10sk';
    case '22': return 'SF7';
    case '23': return 'SF10';
    case '24': return 'SF10sk, SF20sk';
    case '25': return 'B7, B8';
    case '26': return 'Herdkessel';
    case '27': return 'KKE 33';
    case '28': return 'HKD 2.2 XL';
    case '29': return 'HKD 2.2 XL SK / HKD 2.2 SK';
    case '30': return 'KSO 25 / KSO 33';
    case '31': return 'WF 33';
    case '32': return 'WF 50';
    case '33': return 'Panorama';
    case '34': return 'GOT / GOT+GOF flach';
    case '35': return 'GOT / GOT+GOF Eck';
    case '36': return 'GOT / GOT+GOF Tunnel';
    case '37': return 'WF 25';
    case '38': return 'Architektur';
    case '39': return 'KFR';
    case '40': return 'HKD 7 - 13';
    case '41': return 'DF 33';
    case '42': return 'HKD3';
    case '43': return 'Architektur Kessel';
    case '44': return 'Scandinavian';
    case '45': return 'BKH 42-42; BKH 42-50; BKH 42-66';
    case '46': return 'BKH 42-98; BKH 50-82; BKH 50-98; BKH 50-162';
    case '47': return 'BKH Panorama 45-45-45-45; BKH 45-65-45-65; BKH 45-80-45-80; BKH 45-35-60-35;';
    default: return value;
  }
};

export const readStatus = (stage: string, values: string[], remoteIpAddress: string): Status => ({
  ipAddress: remoteIpAddress,

  // '0', '1', '1', '80', '2',  '4',  '0', '331', '2',  '0',  '0', '0', '22', '31', ''
  extendedBurnOff: values[0] === '1', // 0
  eco: values[1] === '1', // 1
  // ???: values[2], // 1
  displayLightness: parseInt(values[3], 10), // 80
  buzzer: parseInt(values[4], 10), // 2
  stokeHint: getStokeHint(values[5]), // 4
  dros: values[6] === '1', // 0
  version: `${values[7].charAt(0)}.${values[7].substring(1)}`, // 331
  verp: values[8], // 2
  refillNow: parseInt(values[10], 10) === 16, // 0
  // ???: values[10], // 0
  // ???: values[11], // 0
  temperature: parseInt(values[12], 10), // 22
  stoveType: getStoveType(values[13]), // 31
  // ???: values[14], // <empty>
  burnOffStage: getStage(stage),

  doorOpen: getStage(stage) === 'door_open',
});
