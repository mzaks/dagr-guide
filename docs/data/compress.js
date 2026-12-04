// Written by tools/build_compress.py: measured sizes of Dagr's commit log. Do not edit.
var COMPRESS = {
 "blocks": [
  {
   "dagr": {
    "blocks": 815,
    "read": 1227,
    "total": 98416,
    "unpacked": 1097
   },
   "json": {
    "blocks": 815,
    "read": 1669,
    "total": 137415,
    "unpacked": 1845
   },
   "records": 1
  },
  {
   "dagr": {
    "blocks": 408,
    "read": 1011,
    "total": 88718,
    "unpacked": 960
   },
   "json": {
    "blocks": 408,
    "read": 1197,
    "total": 107685,
    "unpacked": 1634
   },
   "records": 2
  },
  {
   "dagr": {
    "blocks": 204,
    "read": 1132,
    "total": 80141,
    "unpacked": 1217
   },
   "json": {
    "blocks": 204,
    "read": 1229,
    "total": 87393,
    "unpacked": 2041
   },
   "records": 4
  },
  {
   "dagr": {
    "blocks": 102,
    "read": 1402,
    "total": 71327,
    "unpacked": 1645
   },
   "json": {
    "blocks": 102,
    "read": 1453,
    "total": 74690,
    "unpacked": 2764
   },
   "records": 8
  },
  {
   "dagr": {
    "blocks": 51,
    "read": 1238,
    "total": 65160,
    "unpacked": 1645
   },
   "json": {
    "blocks": 51,
    "read": 1266,
    "total": 67158,
    "unpacked": 2764
   },
   "records": 16
  },
  {
   "dagr": {
    "blocks": 26,
    "read": 1238,
    "total": 61020,
    "unpacked": 1645
   },
   "json": {
    "blocks": 26,
    "read": 1266,
    "total": 62599,
    "unpacked": 2764
   },
   "records": 32
  },
  {
   "dagr": {
    "blocks": 13,
    "read": 3194,
    "total": 57955,
    "unpacked": 4873
   },
   "json": {
    "blocks": 13,
    "read": 3297,
    "total": 59599,
    "unpacked": 8408
   },
   "records": 64
  },
  {
   "dagr": {
    "blocks": 7,
    "read": 3194,
    "total": 55655,
    "unpacked": 4873
   },
   "json": {
    "blocks": 7,
    "read": 3297,
    "total": 57389,
    "unpacked": 8408
   },
   "records": 128
  },
  {
   "dagr": {
    "blocks": 4,
    "read": 3194,
    "total": 55558,
    "unpacked": 4873
   },
   "json": {
    "blocks": 4,
    "read": 3297,
    "total": 56032,
    "unpacked": 8408
   },
   "records": 256
  },
  {
   "dagr": {
    "blocks": 1,
    "read": 53035,
    "total": 53035,
    "unpacked": 87928
   },
   "json": {
    "blocks": 1,
    "read": 55543,
    "total": 55543,
    "unpacked": 149546
   },
   "records": 815,
   "whole": true
  }
 ],
 "count": 815,
 "dictSize": {
  "dagr": 4096,
  "json": 4096
 },
 "each": {
  "dagr": 95156,
  "json": 134155
 },
 "gzip": {
  "dagr": 50659,
  "json": 53854
 },
 "ids": 16300,
 "pin": "420db0d",
 "raw": {
  "dagr": 87928,
  "json": 149546
 },
 "restDict": {
  "dagr": 42718,
  "json": 45154
 },
 "restEach": {
  "dagr": 48729,
  "json": 68367
 },
 "restRaw": {
  "dagr": 45022,
  "json": 76365
 },
 "sample": [
  "{\"id\":\"4965aadb6a64d61be669ac8c311d6b1f99eff200\",\"time\":1794642882,\"subject\":\"spec/46 §46: Dagr wrapped in an ordinary record\",\"files\":1,\"added\":89,\"removed\":0}",
  "{\"id\":\"1bdf9e18df5745f99a631f2089aebeeadde567ba\",\"time\":1794644227,\"subject\":\"spec/46 §46.1: the wrapper is a byte more for an NSID of 24 characters or more\",\"files\":1,\"added\":3,\"removed\":1}",
  "{\"id\":\"420db0dcfab3045e394d1a778536b2b750e83376\",\"time\":1796387602,\"subject\":\"Python: the reference reader reads another schema version's bytes as generated readers do\",\"files\":5,\"added\":314,\"removed\":13}"
 ],
 "sampleDagr": [
  "005401144965aadb6a64d61be669ac8c311d6b1f99eff20002c2a7e0d7060530737065632f343620c2a734363a2044616772207772617070656420696e20616e206f7264696e617279207265636f7264060108590a0056",
  "007301141bdf9e18df5745f99a631f2089aebeeadde567ba0283b2e0d706054f737065632f343620c2a734362e313a20746865207772617070657220697320612062797465206d6f726520666f7220616e204e534944206f662032342063686172616374657273206f72206d6f7265060108030a0175",
  "007e0114420db0dcfab3045e394d1a778536b2b750e833760292e6cad8060559507974686f6e3a20746865207265666572656e63652072656164657220726561647320616e6f7468657220736368656d612076657273696f6e27732062797465732061732067656e657261746564207265616465727320646f060508ba020a0d0180"
 ],
 "text": 55620,
 "train": 400,
 "wanted": 10,
 "zstd": {
  "dagr": 53031,
  "json": 55539
 }
};
