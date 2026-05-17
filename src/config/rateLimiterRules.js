const RULES = {
  free: {
    ai: {
      limit: 5,
      window: 60,
    },
    read: {
      limit: 30,
      window: 60,
    },
  },

  paid: {
    ai: {
      limit: 30,
      window: 60,
    },
    read: {
      limit: 100,
      window: 60,
    },
  },
};

export default RULES;
