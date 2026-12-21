// Built-in sets named after common HiRasmus programs.
// Photo addresses are pinned because each one was checked by eye.

const PHOTOS = {
  "arm": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Extended_arm.jpg/330px-Extended_arm.jpg",
  "ball": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Many_balls.jpg/330px-Many_balls.jpg",
  "car": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/White_Toyota_Corolla_sedan_in_San_Jose_California_dllu.jpg/330px-White_Toyota_Corolla_sedan_in_San_Jose_California_dllu.jpg",
  "chair": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Set_of_fourteen_side_chairs_MET_DP110780.jpg/330px-Set_of_fourteen_side_chairs_MET_DP110780.jpg",
  "chicken": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Male_and_female_chicken_sitting_together.jpg/330px-Male_and_female_chicken_sitting_together.jpg",
  "cow": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Holstein-Friesian_in_Dundee%2C_Quebec.jpg/330px-Holstein-Friesian_in_Dundee%2C_Quebec.jpg",
  "cup": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Cup_and_Saucer_LACMA_47.35.6a-b_%281_of_3%29.jpg/330px-Cup_and_Saucer_LACMA_47.35.6a-b_%281_of_3%29.jpg",
  "dog": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Full_attention_%288067543690%29.jpg/330px-Full_attention_%288067543690%29.jpg",
  "duck": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Anas_platyrhynchos_male_female_quadrat.jpg/330px-Anas_platyrhynchos_male_female_quadrat.jpg",
  "ear": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Human_right_ear_%28cropped%29.jpg/330px-Human_right_ear_%28cropped%29.jpg",
  "eye": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Human_eye_with_blood_vessels.jpg/330px-Human_eye_with_blood_vessels.jpg",
  "finger": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Index_finger_%3D_to_attention.JPG/330px-Index_finger_%3D_to_attention.JPG",
  "foot": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Foot_on_white_background.jpg/330px-Foot_on_white_background.jpg",
  "hand": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Hand%2C_fingers_-_back.jpg/330px-Hand%2C_fingers_-_back.jpg",
  "horse": "https://upload.wikimedia.org/wikipedia/commons/3/36/Applebite-Gentlemen.jpg",
  "knee": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Human_knees.jpg/330px-Human_knees.jpg",
  "nose": "https://upload.wikimedia.org/wikipedia/commons/d/d8/Fort_Ross_Elena_wearing_Traditional_Russian_Costume_%28cropped%29.jpg",
  "pig": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Pig_farm_Vampula_1.jpg/330px-Pig_farm_Vampula_1.jpg",
  "sheep": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/251017_Rokkosan_Pasture_Kobe_Japan07s3.jpg/330px-251017_Rokkosan_Pasture_Kobe_Japan07s3.jpg",
  "shoe": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Air_Jordan_1_Banned.jpg/330px-Air_Jordan_1_Banned.jpg",
  "spoon": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/Soup_Spoon.jpg/330px-Soup_Spoon.jpg",
  "penny": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/US_One_Cent_Obv.png/330px-US_One_Cent_Obv.png",
  "nickel": "https://upload.wikimedia.org/wikipedia/en/c/ce/US_Nickel_Obverse.jpeg",
  "dime": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Dime_Obverse_13.png/330px-Dime_Obverse_13.png",
  "quarter": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/2022_Washington_quarter_obverse.jpeg/330px-2022_Washington_quarter_obverse.jpeg",
  "Mercury": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Mercury_in_true_color.jpg/330px-Mercury_in_true_color.jpg",
  "Venus": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Venus_Mariner_10_true_color.png/330px-Venus_Mariner_10_true_color.png",
  "Earth": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Meteosat-12-fci-march-equinox-2025-noon.jpg/330px-Meteosat-12-fci-march-equinox-2025-noon.jpg",
  "Mars": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png/330px-Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png",
  "Jupiter": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Jupiter_OPAL_2024.png/330px-Jupiter_OPAL_2024.png",
  "Saturn": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Saturn_global_view_from_Cassini%2C_rings_open_Better_Colour.png/330px-Saturn_global_view_from_Cassini%2C_rings_open_Better_Colour.png",
  "Uranus": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Uranus_Voyager2_color_calibrated.png/330px-Uranus_Voyager2_color_calibrated.png",
  "Neptune": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Neptune_Voyager2_color_calibrated.png/330px-Neptune_Voyager2_color_calibrated.png"
}

const svg = (content) => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fff"/>${content}</svg>`)}`

const glyph = (text, size, color = '#111827') => svg(
  `<text x="100" y="104" font-family="Arial, sans-serif" font-size="${size}" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="central">${text}</text>`)

const swatch = (hex) => svg(`<rect x="20" y="20" width="160" height="160" rx="16" fill="${hex}" stroke="#9ca3af" stroke-width="3"/>`)

const photos = (labels) => Object.fromEntries(labels.map(l => [l, { url: PHOTOS[l] }]))
const emoji  = (map) => Object.fromEntries(Object.entries(map).map(([l, e]) => [l, { drawn: glyph(e, 130), replaceable: true }]))
const text   = (labels, size) => Object.fromEntries(labels.map(l => [l, { drawn: glyph(l, size) }]))

const COINS   = photos(['penny', 'nickel', 'dime', 'quarter'])
const NUMBERS = text(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], 110)
const LETTERS = text('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), 130)
const HELPERS = emoji({
  'police officer': '👮', firefighter: '🧑‍🚒', doctor: '🧑‍⚕️', teacher: '🧑‍🏫',
  chef: '🧑‍🍳', farmer: '🧑‍🌾', 'construction worker': '👷',
})
const OBJECTS = photos(['ball', 'cup', 'spoon', 'chair', 'car', 'shoe'])

const set = (type, id, name, sd, items) => ({
  id: `ready-${id}`,
  name,
  sd,
  stimulusType: type,
  typicalStimuli: Object.keys(items),
  items,
  arraySizeCfg: type === 'tact' ? { min: 1, max: 1, default: 1 } : { min: 2, max: 6, default: 3 },
  ready: true,
})
const tact   = (...args) => set('tact', ...args)
const listen = (...args) => set('receptive', ...args)

export const READY_FOLDERS = [
  {
    name: 'Tacting',
    emoji: '🗣️',
    sets: [
      tact('tact-body', 'Body parts (D 9J)', 'What is this?',
        photos(['eye', 'ear', 'nose', 'hand', 'foot', 'arm', 'knee', 'finger'])),
      tact('tact-coins', 'Coins (D 10L)', 'What coin is this?', COINS),
      tact('tact-colors', 'Colors (D 9L)', 'What color is this?',
        Object.fromEntries(Object.entries({
          red: '#dc2626', blue: '#2563eb', yellow: '#facc15', green: '#16a34a', orange: '#f97316',
          purple: '#7c3aed', pink: '#ec4899', black: '#111827', white: '#ffffff', brown: '#92400e',
        }).map(([l, hex]) => [l, { drawn: swatch(hex) }]))),
      tact('tact-emotions', 'Emotions (D 12P)', 'How do they feel?',
        emoji({ happy: '😀', sad: '😢', angry: '😠', scared: '😨', surprised: '😮', tired: '🥱' })),
      tact('tact-farm', 'Farm animals (D 10O)', 'What animal is this?',
        photos(['cow', 'pig', 'horse', 'sheep', 'duck', 'chicken'])),
      tact('tact-planets', 'Planet names (10R)', 'What planet is this?',
        photos(['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'])),
      tact('tact-plants', 'Plants (D 9N)', 'What is this?',
        emoji({ tree: '🌳', sunflower: '🌻', cactus: '🌵', 'palm tree': '🌴', tulip: '🌷', clover: '🍀' })),
      tact('tact-letters', 'Letters (9O)', 'What letter is this?', LETTERS),
      tact('tact-numbers', 'Numbers (9P)', 'What number is this?', NUMBERS),
      tact('tact-objects', 'Common objects (G9)', 'What is this?', OBJECTS),
      tact('tact-helpers', 'Community helpers', 'Who is this?', HELPERS),
      tact('tact-actions', '10 actions', 'What are they doing?',
        emoji({
          running: '🏃', walking: '🚶', swimming: '🏊', dancing: '💃', sleeping: '🛌',
          'riding a bike': '🚴', climbing: '🧗', 'doing a cartwheel': '🤸', 'taking a bath': '🛀', 'bouncing a ball': '⛹️',
        })),
      tact('tact-seasons', 'Seasons (D 11S)', 'What season is this?',
        emoji({ spring: '🌷', summer: '🏖️', fall: '🍂', winter: '⛄' })),
    ],
  },
  {
    name: 'Listener Responding',
    emoji: '👆',
    sets: [
      listen('lr-objects', 'Common items (array 3)', 'Touch the ___.', OBJECTS),
      listen('lr-coins', 'Coins (10B)', 'Touch the ___.', COINS),
      listen('lr-helpers', 'Community helpers (D 10G)', 'Touch the ___.', HELPERS),
      listen('lr-numbers', 'Numbers (D 9G)', 'Touch ___.', NUMBERS),
      listen('lr-sounds', 'Letter sounds (10A)', 'Which letter says the ___ sound?', LETTERS),
      listen('lr-two-sounds', 'Two-letter sounds (10F)', 'Which one says the ___ sound?',
        text(['sh', 'ch', 'th', 'wh', 'ph', 'ck'], 100)),
    ],
  },
]
