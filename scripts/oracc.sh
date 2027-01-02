# Downloads from Oracc, for other scripts to source. Needs $work to be a
# temporary folder:
#
#   source scripts/oracc.sh
#   oracc "https://$host/projects.json"
#
# Needs curl and openssl.

host=oracc.museum.upenn.edu

# Oracc's server sends its certificate without the intermediate certificate
# that signed it, so curl can't build a chain to a trusted root. Browsers fill
# the gap by downloading the intermediate from the address in the server's
# certificate (its Authority Information Access), and so does this. The
# intermediate is checked against the system's roots before it's trusted.
openssl s_client -connect "$host:443" -servername "$host" < /dev/null 2> /dev/null |
  openssl x509 > "$work/server.pem"
issuer=$(openssl x509 -in "$work/server.pem" -noout -ext authorityInfoAccess |
  sed -n 's/^ *CA Issuers - URI://p')
curl -sSf "$issuer" | openssl x509 -inform DER > "$work/intermediate.pem"
roots="$(openssl version -d | cut -d '"' -f 2)/cert.pem"
openssl verify -CAfile "$roots" "$work/intermediate.pem" > /dev/null
cat "$roots" "$work/intermediate.pem" > "$work/ca.pem"

oracc() {
  curl -sSf --retry 3 --cacert "$work/ca.pem" "$@"
}
