FROM localstack/localstack:latest

RUN apt update && apt install -y \
	tmux \
	nodejs \
	bash vim \
	build-essential \
	g++ \
	ssh \
	openssh-server \
	openssh-client \
	&& rm -rf /var/lib/apt/lists/* \
	&& mkdir -p /var/run/sshd \
	&& echo 'root:root' | chpasswd \
	&& sed -i 's/#PermitRootLogin prohibit-password/PermitRootLogin yes/' /etc/ssh/sshd_config \
	&& sed -i 's@session\s*required\s*pam_loginuid.so@session optional pam_loginuid.so@g' /etc/pam.d/sshd

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

WORKDIR /snippets

COPY snippets .
RUN --mount=type=cache,target=/root/.npm \
 cd node && npm install --verbose
RUN --mount=type=cache,target=/root/.cache/pip \
    cd ../python && python -m pip install -r requirements.txt

# Expose SSH port
EXPOSE 22

ENTRYPOINT ["/entrypoint.sh"]
