@0xbf5147cbbecf40c1;
struct Person { name @0 :Text; age @1 :UInt8; score @2 :UInt32; }
struct Crowd { people @0 :List(Person); }
