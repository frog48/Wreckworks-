// Who collides with whom.
export const G_WORLD = 1, G_CAR = 2, G_DEB = 4, G_NPC = 8, G_PROP = 16, G_WALL = 32, G_VIEW = 64;      // G_PROP: street furniture that gives way to vehicles but not to people, bullets or loose pieces
export const groups = (member, filter) => (member << 16) | filter;
