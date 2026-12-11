# API Testing 

This folder contains the [Bruno](https://www.usebruno.com/) collection that can be used to test new apis or asses no regression after a development. 

You can either import this collections in your Bruno instance or run the collection using [bru cli](https://docs.usebruno.com/bru-cli/overview) with the following commands: 

```bash
# You must be in the root of the collection
cd ./bru/io-wallet-user-func

# This will target your local instance
bru run --env Local
```

You can use the Local env as base environment to invoke also the real functions deployed on the target environments. 
