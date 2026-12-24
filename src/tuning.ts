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
  GREET_TIME: 1.3,
  TOUCH_GLOW: 0.7, // how long the happy face stays after the last stroke
  SLEEP_AFTER: 75, // idle this long and the pet dozes off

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

  // brush
  BRUSH_FLUFF_EVERY: 0.35, // brushing distance between puffs of loose wool

  // camera-free views
  VIEW_FOV: 34,
  NOOK_WIDTH: 1.32, // how many pet heights fit across the screen
  NOOK_ABOVE_PX: 128, // room kept for the heading
  NOOK_BELOW_PX: 350, // and for the needs, button and tabs
  DESK_WIDTH: 2.5,
  DESK_FOLLOW: 0.65,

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
  COST_FETCH: 9, // energy spent per fetch
  // care: how fast needs drift, in points per hour
  FULL_LOSS_PER_HOUR: 7,
  CLEAN_LOSS_PER_HOUR: 2,
  PEP_GAIN_PER_HOUR: 14,
  NEED_FLOOR: 25, // needs stop here: pets get wistful, never ill
  WISH_BELOW: 55, // ask for something under this
  BRUSH_FOR_STICKER: 2.4, // brushing distance that completes the daily task
} as const;
