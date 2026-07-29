FROM atmoz/sftp:latest

RUN apt update
RUN apt install -y python3 python3-pip vim htop
RUN rm -rfv /var/lib/apt/lists/*
WORKDIR /scripts
RUN python3 -m pip install boto3 watchdog
WORKDIR /scripts
COPY ./sftp/ ./
RUN chmod +x entrypoint.sh

ENTRYPOINT ["/scripts/entrypoint.sh"]