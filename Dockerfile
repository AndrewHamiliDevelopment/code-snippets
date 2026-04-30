FROM localstack/localstack:latest

RUN apt update && apt install -y tmux nodejs bash vim build-essential g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /snippets

COPY snippets .
RUN cd node && npm install --verbose && cd ../python && python -m pip install -r requirements.txt
