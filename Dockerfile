FROM localstack/localstack:latest

RUN apt update && apt install -y nodejs bash vim && rm -rf /var/lib/apt/lists/*

WORKDIR /snippets

COPY snippets .