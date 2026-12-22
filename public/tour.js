/* The model's real answers to the tour's requests. Made by `npm run record`: don't edit by hand. */
export default [
 {
  "text": "show reviews and hide the map",
  "steps": [
   {
    "at": 12,
    "out": {
     "kind": "do",
     "label": "Show Reviews",
     "ops": [
      {
       "op": "insert",
       "id": "reviews",
       "type": "Reviews",
       "after": "start"
      }
     ],
     "p": 0.6260096424,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "show",
         78
        ],
        [
         "last",
         6
        ],
        [
         "first",
         5
        ]
       ]
      },
      {
       "title": "Which widget shows that?",
       "of": 30,
       "picks": [
        [
         "Reviews",
         79
        ],
        [
         "Kpi: refunds",
         2
        ],
        [
         "OrdersTable",
         2
        ]
       ]
      }
     ],
     "ms": 357
    }
   },
   {
    "at": 29,
    "out": {
     "kind": "do",
     "label": "Show Reviews. Remove World map",
     "ops": [
      {
       "op": "insert",
       "id": "reviews",
       "type": "Reviews",
       "after": "start"
      },
      {
       "op": "remove",
       "id": "map"
      }
     ],
     "p": 0.46746822000000005,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "remove",
         76
        ],
        [
         "show",
         17
        ],
        [
         "screen",
         2
        ]
       ]
      },
      {
       "title": "Which one on the screen?",
       "of": 11,
       "picks": [
        [
         "map",
         94
        ],
        [
         "(absent)",
         2
        ],
        [
         "(that)",
         1
        ]
       ]
      }
     ],
     "ms": 392
    }
   }
  ]
 },
 {
  "text": "make it dark",
  "steps": [
   {
    "at": 12,
    "out": {
     "kind": "do",
     "label": "Set theme to dark",
     "ops": [
      {
       "op": "setting",
       "name": "theme",
       "value": "dark"
      }
     ],
     "p": 0.8856071730199999,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "screen",
         87
        ],
        [
         "show",
         6
        ],
        [
         "other",
         2
        ]
       ]
      },
      {
       "title": "Which theme?",
       "of": 6,
       "picks": [
        [
         "dark",
         98
        ],
        [
         "(unsaid)",
         1
        ]
       ]
      }
     ],
     "ms": 267
    }
   }
  ]
 },
 {
  "text": "when are we busiest?",
  "steps": [
   {
    "at": 20,
    "out": {
     "kind": "do",
     "label": "Show Busy hours",
     "ops": [
      {
       "op": "insert",
       "id": "busy-hours",
       "type": "BusyHours",
       "after": "start"
      }
     ],
     "p": 0.5066922209299999,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "show",
         87
        ],
        [
         "other",
         7
        ],
        [
         "first",
         2
        ]
       ]
      },
      {
       "title": "Which widget shows that?",
       "of": 30,
       "picks": [
        [
         "BusyHours",
         58
        ],
        [
         "TrendChart: visits",
         14
        ],
        [
         "TrendChart",
         6
        ]
       ]
      }
     ],
     "ms": 206
    }
   }
  ]
 },
 {
  "text": "put products first",
  "steps": [
   {
    "at": 18,
    "out": {
     "kind": "do",
     "label": "Move to the top: Top products, revenue",
     "ops": [
      {
       "op": "move",
       "id": "products",
       "after": "start"
      }
     ],
     "p": 0.8967,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "first",
         90
        ],
        [
         "show",
         5
        ],
        [
         "last",
         2
        ]
       ]
      },
      {
       "title": "Which one on the screen?",
       "of": 12,
       "picks": [
        [
         "busy-hours",
         31
        ],
        [
         "products",
         31
        ],
        [
         "(absent)",
         22
        ]
       ]
      }
     ],
     "ms": 287
    }
   }
  ]
 },
 {
  "text": "i pack orders, what needs to go out?",
  "steps": [
   {
    "at": 36,
    "out": {
     "kind": "do",
     "label": "Show Orders list, unfulfilled",
     "ops": [
      {
       "op": "insert",
       "id": "orders-table-unfulfilled",
       "type": "OrdersTable",
       "props": {
        "status": "unfulfilled"
       },
       "after": "start"
      }
     ],
     "p": 0.5088072834,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "show",
         48
        ],
        [
         "first",
         24
        ],
        [
         "last",
         9
        ]
       ]
      },
      {
       "title": "Which one on the screen?",
       "of": 12,
       "picks": [
        [
         "(absent)",
         57
        ],
        [
         "orders-list",
         26
        ],
        [
         "products",
         10
        ]
       ]
      }
     ],
     "ms": 262
    }
   }
  ]
 },
 {
  "text": "sunset colors, last 90 days",
  "steps": [
   {
    "at": 14,
    "out": {
     "kind": "do",
     "label": "Set theme to sunset",
     "ops": [
      {
       "op": "setting",
       "name": "theme",
       "value": "sunset"
      }
     ],
     "p": 0.833704915064,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "screen",
         84
        ],
        [
         "show",
         5
        ],
        [
         "other",
         4
        ]
       ]
      },
      {
       "title": "Which theme?",
       "of": 6,
       "picks": [
        [
         "sunset",
         98
        ]
       ]
      }
     ],
     "ms": 151
    }
   },
   {
    "at": 27,
    "out": {
     "kind": "do",
     "label": "Set theme to sunset. Set period to 90 days",
     "ops": [
      {
       "op": "setting",
       "name": "theme",
       "value": "sunset"
      },
      {
       "op": "setting",
       "name": "period",
       "value": "90 days"
      }
     ],
     "p": 0.742225262988,
     "how": [
      {
       "title": "What should happen?",
       "of": 8,
       "picks": [
        [
         "screen",
         59
        ],
        [
         "show",
         29
        ],
        [
         "remove",
         4
        ]
       ]
      },
      {
       "title": "Which theme?",
       "of": 6,
       "picks": [
        [
         "sunset",
         99
        ]
       ]
      },
      {
       "title": "Which period?",
       "of": 4,
       "picks": [
        [
         "90 days",
         96
        ],
        [
         "(unsaid)",
         3
        ]
       ]
      }
     ],
     "ms": 463
    }
   }
  ]
 }
];
