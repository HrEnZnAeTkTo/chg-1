'use strict';

const STATUSES = {
  noob:   { label: 'NOOB',   price: 'бесплатно',  desc: 'НПС',                                      color: '#888',    bg: '#f0f0f0' },
  pro:    { label: 'PRO',    price: '700 p',       desc: 'бесплатный алко',                           color: '#1a6b3c', bg: '#eaf7f0' },
  hacker: { label: 'HACKER', price: '2 000 p',     desc: 'важный, доступ к весу и бесплатный алко',    color: '#1a4e8c', bg: '#eaf2fd' },
  god:    { label: 'GOD',    price: 'бесценно',    desc: 'орг',                                       color: '#8c6e0a', bg: '#fdf7e3' },
  ultra:  { label: 'ULTRA',  price: 'по приглашению', desc: 'высший статус',                           color: '#9b2d8e', bg: '#faedf8' },
};

const STATUS_ORDER = ['noob', 'pro', 'hacker', 'god', 'ultra'];

const MOCK = {
  users: {
    'admin@tusovka.ru': { password: '1234', name: 'MARK P.', status: 'god', role: 'admin' }
  },

  drinks: [
    { id: 1,  name: 'Jagermeister',   type: 'shot',     price: '400 p',  desc: '50 мл'           },
    { id: 2,  name: 'Bud',            type: 'beer',     price: '200 p',  desc: '0.5 л'            },
    { id: 3,  name: 'Heineken',        type: 'beer',     price: '250 p',  desc: '0.5 л'            },
    { id: 4,  name: 'Corona',          type: 'beer',     price: '300 p',  desc: '0.33 л'           },
    { id: 5,  name: 'Jack Daniels',    type: 'bottle',   price: '500 p',  desc: '50 мл'            },
    { id: 6,  name: 'Aperol Spritz',   type: 'cocktail', price: '450 p',  desc: 'коктейль'         },
    { id: 7,  name: 'Mojito',          type: 'cocktail', price: '400 p',  desc: 'коктейль'         },
    { id: 8,  name: 'Red Wine',        type: 'wine',     price: '350 p',  desc: 'бокал'            },
    { id: 9,  name: 'Вода',            type: 'water',    price: '100 p',  desc: '0.5 л'            },
    { id: 10, name: 'Red Bull',        type: 'energy',   price: '250 p',  desc: '0.25 л'           },
  ],

  tasks: [
    { id: 1, title: 'Принести лёд',    desc: 'С кухни, 2 пакета',       status: 'open'   },
    { id: 2, title: 'Включить музыку',  desc: 'Плейлист на ноуте Марка', status: 'urgent' },
    { id: 3, title: 'Вынести мусор',    desc: '',                        status: 'done'   },
  ],

  guests: [
    { id: 1,  name: 'MARK P.',      status: 'god',    note: 'hende hoh'         },
    { id: 2,  name: 'EVGENI YA.',   status: 'god',    note: 'penis'             },
    { id: 3,  name: 'KIRILL K.',    status: 'god',    note: 'loh'               },
    { id: 4,  name: 'Денис М.',     status: 'hacker', note: ''                  },
    { id: 5,  name: 'Влат Р.',      status: 'noob',   note: 'bolshoy'           },
    { id: 6,  name: 'Леша З.',      status: 'noob',   note: 'раздатчик'         },
    { id: 7,  name: 'Степчик П.',   status: 'pro',    note: ''                  },
    { id: 8,  name: 'Андрей К.',    status: 'noob',   note: ''                  },
    { id: 9,  name: 'Григорий Л.',  status: 'noob',   note: ''                  },
    { id: 10, name: 'Вано П.',      status: 'hacker', note: ''                  },
    { id: 11, name: 'Лена Г.',      status: 'noob',   note: ''                  },
    { id: 12, name: 'Даша Г.',      status: 'pro',    note: 'pro borschy'       },
    { id: 13, name: 'Максим Г.',    status: 'noob',   note: ''                  },
    { id: 14, name: 'Кристина Г.',  status: 'noob',   note: ''                  },
    { id: 15, name: 'Маня К.',      status: 'noob',   note: ''                  },
    { id: 16, name: 'Антон Т.',     status: 'hacker', note: ''                  },
    { id: 17, name: 'Григорий Б.',  status: 'pro',    note: ''                  },
    { id: 18, name: 'Федор Б.',     status: 'pro',    note: 'bez prav na mishu' },
    { id: 19, name: 'Денис Г.',     status: 'noob',   note: 'bez prav na mishu' },
    { id: 20, name: 'Максон ВСУ.',  status: 'pro',    note: ''                  },
    { id: 21, name: 'Даша Меф.',    status: 'noob',   note: ''                  },
    { id: 22, name: 'Федя О.',      status: 'noob',   note: ''                  },
    { id: 23, name: 'Егор хз',      status: 'noob',   note: ''                  },
    { id: 24, name: 'Яра Т.',       status: 'noob',   note: ''                  },
  ]
};
