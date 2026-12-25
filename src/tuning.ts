// Every number a player can feel. Change these, not the code that reads them.
// Lengths are in pet heights (1 = one pet tall), times in seconds, angles in radians.
export const T = {
  // simulation
  STEP: 1 / 60,
  MAX_FRAME: 0.1, // longer gaps (tab switch) are cut to this, so pets never teleport

  // size on a real desk, in metres: small, medium, large
  SIZES_M: [0.12, 0.18, 0.28],
  ROAM_RADIUS: 2.2, // on a real desk
  ROAM_MAX_M: 0.35, // never further than this from the spot you picked, whatever the size
  ROAM_VIRTUAL: 1.25, // on the camera-free desk

  // hopping
  HOP_LENGTH: 0.38,
  HOP_TIME: 0.3,
  HOP_HEIGHT: 0.17,
  HOP_PAUSE: 0.05,
  WADDLE: 0.2, // how far the bear rocks to one side with each step
  SLIDE_TIME: 0.5, // the duck gives a push and glides instead
  SLIDE_LIFT: 0.35, // and its jumps for joy barely leave the desk
  CHASE_SPEEDUP: 1.45,
  TURN_SPEED: 9,

  // squash and stretch
  LAND_SQUASH: 2.6,
  SPRING_STIFF: 240,
  SPRING_DAMP: 15,
  BREATH_RATE: 2.1,
  BREATH_SIZE: 0.012,

  // looking and blinking
  LOOK_SPEED: 7,
  LOOK_YAW_MAX: 0.75,
  LOOK_PITCH_MAX: 0.4,
  BLINK_MIN: 1.6,
  BLINK_MAX: 5,
  BLINK_TIME: 0.12,

  // moods
  IDLE_MIN: 2.2,
  IDLE_MAX: 6,
  HAPPY_TIME: 1.15,
  HAPPY_JUMP: 0.3,
  EAT_TIME: 2.8,
  LEFTOVERS: 1.2, // seconds the bones, rinds and twigs stay after a meal
  GREET_TIME: 1.5, // how long it shows you it is glad to be called
  CALL_SPEED: 1.5, // it hurries when you call
  CALL_PATIENCE: 4, // seconds of running before it answers from wherever it is
  TOUCH_GLOW: 0.7, // how long the happy face stays after the last stroke
  SLEEP_AFTER: 75, // idle this long and the pet dozes off

  // long petting or brushing
  LOVE_PAUSE: 0.8, // lifting the finger this briefly still counts as going on
  CUDDLE_AFTER: 4, // seconds of petting until it rolls over or melts
  DOZE_AFTER: 12, // and until it falls asleep like that
  CUDDLE_STAY: 4, // left alone this long, it gets up again
  LOVE_HEART_EVERY: 1.3,

  // ball
  BALL_RADIUS: 0.13,
  BALL_GRAVITY: 9,
  BALL_BOUNCE: 0.52,
  BALL_DRAG: 1.25,
  BALL_KEEP: 0.45, // sideways speed left after each bounce
  THROW_TIME: 0.6, // seconds in the air
  THROW_SLOW: 0.6, // flick speed, in screen heights per second, that lands nearest
  THROW_FAST: 3.2, // and the one that lands farthest
  THROW_NEAR: -0.35, // landing spots along the throw, as a share of the roaming radius
  THROW_FAR: 0.92,
  BALL_RETURN: 0.8, // after a fetch, the ball lies this long before hopping back to your hand
  BALL_HAND_M: 0.3, // how far in front of the phone the ball floats
  TIRED_BELOW: 12, // too sleepy to chase under this

  // pointing at real things
  EDGE_NEAREST: 0.75, // a desk edge is never closer than this to the pet's spot
  LOOP_SLACK: 0.92, // people circle a little outside the mug
  CUP_WIDTH_M: 0.08, // a tap instead of a loop means a mug this size
  CUP_TALL_M: 0.095,
  CUP_MIN_M: 0.045,
  CUP_MAX_M: 0.15,

  // cat: pushing things off
  PUSH_START: 0.72, // how far from the edge the thing starts
  PUSH_STEP: 0.24, // slide per slap
  PUSH_GAP: 0.46, // how far behind the thing the cat stands
  STARE_MIN: 0.7, // it looks you in the eye this long before each slap
  STARE_MAX: 1.7,
  FEINT_CHANCE: 0.25, // sometimes the paw goes up and nothing happens
  TEETER_TIME: 0.9, // time to notice, before it goes over
  FALL_GRAVITY: 2,
  FALL_DEPTH: 3.4,
  CATCH_PX: 92, // how close a finger must come, in screen points
  CATCH_FLOOR: 110, // once it drops out of view it can still be caught this far above the bottom of the screen
  CATCHES_TO_WIN: 3,

  // dog: catching high balls
  LOFT_TIME: 1.15, // seconds a high throw stays up
  LEAP_TIME: 0.5,
  LEAP_HEIGHT: 0.62,
  LEAP_REACH: 0.42, // how far from the landing spot it can still jump for it
  DASH_SPEED: 2.1,
  LEAPS_TO_WIN: 3,

  // bear: the hug
  HUG_REACH: 0.62, // how far from its middle a finger still counts, in pet heights
  HUG_MARKS: [8, 16, 30], // seconds: at the first it falls asleep, and each one gives wool

  // duck: the belly slide
  SLIDE_NEAR: 0.35, // the slowest flick goes this far
  SLIDE_FAR: 2.3, // and the fastest this far
  SLIDE_SLOWNESS: 0.42, // seconds for each pet height it covers
  SLIDES_TO_WIN: 3,
  POND_RADIUS: 0.42,
  POND_NEAR: 0.8, // the pond turns up at least this far from it
  POND_FAR: 1.65,

  // koala: focus time
  FOCUS_MINUTES: [5, 15, 25],
  FOCUS_FPS: 15, // the screen may stay on for 25 minutes, so draw slowly

  // capybara: the bath
  BATH_FILL: 0.86, // how much of the mug's width the pet fills
  BATH_SWAY: 0.13, // head sway, growing with every yuzu
  BATH_SWAY_GROW: 0.03,
  BATH_SWAY_TIME: 3.1,
  YUZU_DROP_TIME: 0.55,
  YUZU_GRIP: 0.082, // how far off centre a yuzu may land and still stay
  YUZU_TO_WIN: 3,

  // guinea pigs: the bag
  RUSTLE_PER_UNIT: 0.2, // excitement per screen width of rubbing
  RUSTLE_MIC_PER_SECOND: 0.3,
  RUSTLE_FADE: 0.05,
  EAR_OVER_NOISE: 0.05, // how far above the room's own hiss a crackle must rise
  EAR_HIGH_SHARE: 0.62, // high sounds against low ones; speech stays under this
  EAR_FLOOR_MAX: 0.3, // never treat more than this as background
  EAR_FLICKER: 6,
  EAR_PATIENCE: 12, // seconds to wait for the permission question
  PERK_AT: 0.08, // excitement at which the first one looks up
  HERD_AT: 0.35, // excitement that brings the others

  // wool: what the pets give for your basket
  WOOL_BRUSH: 1, // balls for a good brushing, once a day per pet
  WOOL_TRICKS_A_DAY: 3, // most balls one pet's signature trick gives in a day

  // stickers to collect. The other goals are the tricks' own
  STICKER_LEAPS: 5, // balls the dog must catch in a row
  STICKER_FOCUS: 50, // minutes with the koala in one day
  STICKER_FEASTS: 3, // feasts for the guinea pigs in one day
  STICKER_MEALS: 10,

  // album: how large photos are kept. One whole photo takes about 0.15 MB
  PHOTO_LONG: 1600, // points along its long side
  PHOTO_QUALITY: 0.8,
  PRINT_WIDE: 400, // the little print the album shows
  PRINT_SHAPE: 1 / 1.13, // width to height
  PRINT_QUALITY: 0.78,
  CAPTION_MAX: 20, // characters under a photo

  // brush
  BRUSH_FLUFF_EVERY: 0.35, // brushing distance between puffs of loose wool

  // camera-free views
  VIEW_FOV: 34,
  NOOK_WIDTH: 1.32, // how many pet heights fit across the screen
  NOOK_WIDTH_FOCUS: 1.75, // wider when the pencil pot joins it
  NOOK_ABOVE_PX: 128, // room kept for the heading
  NOOK_BELOW_PX: 350, // and for the needs, button and tabs
  DRESS_ABOVE_PX: 106, // the dressing screen has a shorter heading, but hats need room
  ROOM_WIDTH: 1.85, // with furniture around the rug the pet is drawn smaller
  ROOM_BELOW_PX: 372,
  ROOM_BELOW_PART: 0.455, // but never more than this part of a short screen
  VISIT_WIDTH: 1.75, // while it uses a piece, the view moves over to it
  VISIT_SIDE: 0.8, // this much of the way, so that the rug stays in sight
  VISIT_EDGE: 0.42, // or further, so that the pet is never nearer to the edge than this
  ARRANGE_WIDTH: 2.9, // arranging shows the whole floor
  ARRANGE_ABOVE_PX: 60,
  ARRANGE_FLOOR_PX: 90, // floor left free between the rug and the drawer
  GLIDE: 5, // how quickly the view moves from one framing to the next
  MAT_WIDTH: 1.3, // the felting mat
  MAT_PITCH: 0.66, // radians looking down
  MAT_MIDDLE: 0.6, // height that sits in the middle of the screen; higher moves the mat down
  MAT_BELOW_PX: 150, // room for the progress bar and the hint
  CRAFT_LOOSE: 0.26, // how shaggy a piece is before the first stab
  DESK_WIDTH: 2.5,
  DESK_FOLLOW: 0.65,

  // sound
  VOLUME: 1, // each sound's own strength is set in sounds/mix.mjs
  VOICE_WANDER: 0.05, // how far pitch drifts from one time to the next; twice as far for sounds with a single take

  // the nook
  NIGHT_FROM: 18, // o'clock, on the phone's own clock
  NIGHT_TO: 6,
  DUSK_TIME: 1.5, // seconds the light takes to change
  LAMP_TIME: 0.35,
  DROP_FROM: 0.7, // a piece you put down falls this far
  DROP_GRAVITY: 11,
  DROP_BOUNCE: 0.28,
  VISIT_AFTER_MIN: 24, // left alone this many seconds, the pet goes to a piece by itself
  VISIT_AFTER_MAX: 50,
  VISIT_STAY_OWN: 24, // and comes back after this long
  VISIT_STAY: 45, // sent there by you and not touched again

  // furniture
  HOP_IN_TIME: 0.62,
  PUDDING_STIFF: 210,
  PUDDING_DAMP: 1.3, // low, so one poke wobbles for a long time
  PUDDING_POKE: 2.6,
  SWING_PULL: 10.5, // higher swings faster
  SWING_DAMP: 0.16,
  SWING_PUSH: 3.2, // for a finger that crosses the whole screen
  SWING_TAP: 0.7,
  SWING_MAX: 0.95, // radians
  SWING_JOY: 0.5, // from here on it throws its arms up
  TREE_SHAKES: 2, // taps, or as much shaking, until a fruit drops
  FRUIT_GRAVITY: 7,
  FRUIT_BACK: 4, // seconds until it has grown again
  BOX_HIDE_MIN: 1.4,
  BOX_HIDE_MAX: 3.2,
  BOX_PEEK_MIN: 1.3,
  BOX_PEEK_MAX: 2.6,
  LAMP_DESK: 0.26, // how strongly the lamp's glow lies on the desk

  // turning the pet around at home
  SPIN_PER_WIDTH: 4.4, // radians for a swipe across the whole screen
  SPIN_AFTER_PX: 44, // on the pet itself, a stroke this long in one direction also turns it; shorter rubs only pet
  SPIN_FRICTION: 4, // how soon a flick runs out
  SPIN_MAX: 9, // radians a second
  SPIN_STAY: 6, // seconds it stays the way you left it
  SPIN_BACK_TIME: 0.7,

  // music
  MUSIC_VOLUME: 0.8, // next to the pets' voices
  MUSIC_FADE_IN: 1.6,
  MUSIC_FADE_OUT: 0.8,

  // felting: each pair runs from the easiest piece to the hardest
  TUFTS_EASY: 14, // loose tufts to flatten in all
  TUFTS_HARD: 26,
  STABS_PER_TUFT: 3,
  TUFT_EVERY_EASY: 0.75, // seconds between new tufts
  TUFT_EVERY_HARD: 0.4,
  TUFT_PATIENCE_EASY: 5, // left alone this long, a tuft puffs back up and costs neatness
  TUFT_PATIENCE_HARD: 3.9,
  TUFT_PX: 58, // how close a finger must come, in screen points
  PAW_FIRST: 2.6, // seconds before the pet first joins in
  PAW_EVERY_EASY: 3,
  PAW_EVERY_HARD: 1.6,
  PAW_REACH: 0.5, // the warning: the paw is on its way
  PAW_REST_EASY: 1,
  PAW_REST_HARD: 1.5,
  PAW_BACK: 0.3,
  PAW_FEINT: 0.45, // on the hardest piece, how often the paw turns back halfway
  NEAT_COST_PAW: 0.12,
  NEAT_COST_PUFF: 0.06,
  NEAT_THREE: 0.85, // neatness for three stars, and for two
  NEAT_TWO: 0.55,
  CRAFT_SIZE: 1.75, // pieces are shown larger on the mat than on a pet

  // felt pieces
  PIECE_FUR: 0.018,
  PIECE_LAYERS: 8,
  HOME_FUR: 0.022, // furniture is large and seen from further away, so longer wool in fewer layers
  HOME_LAYERS: 6,
  ROOM_PET_LAYERS: 12, // at home among furniture the pet is drawn smaller, so it needs fewer layers of wool
  LOOSE_FUR: 0.11, // extra length before any felting

  // fur
  FUR_LENGTH: 0.028,
  FUR_LAYERS_MAX: 16,
  FUR_LAYERS_MIN: 6,
  FUR_SWAY: 0.012,
  FPS_LOW: 45, // below this, drop fur layers
  FPS_HIGH: 57, // above this, add them back

  // care: how much one action gives, out of 100
  GAIN_FEED: 40,
  GAIN_BRUSH_PER_UNIT: 7,
  GAIN_FETCH: 14,
  GAIN_STROKE_PER_SECOND: 5,
  GAIN_TRICK: 5,
  COST_FETCH: 9, // energy spent per fetch
  // care: how fast needs drift, in points per hour
  FULL_LOSS_PER_HOUR: 7,
  CLEAN_LOSS_PER_HOUR: 2,
  PEP_GAIN_PER_HOUR: 14,
  NEED_FLOOR: 25, // needs stop here: pets get wistful, never ill
  WISH_BELOW: 55, // ask for something under this
  BRUSH_FOR_STICKER: 2.4, // brushing distance that completes the daily task
} as const;
