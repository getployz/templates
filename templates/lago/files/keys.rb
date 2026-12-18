require "openssl"
require "base64"

seed = ENV.delete("LAGO_RSA_SEED") or abort("LAGO_RSA_SEED is not set")
e = OpenSSL::BN.new(65537)

bytes = lambda do |label, length|
  (0...(length + 31) / 32).map { |i| OpenSSL::HMAC.digest("SHA256", seed, "#{label}/#{i}") }.join.byteslice(0, length)
end

prime = lambda do |label|
  (0..).each do |i|
    candidate = bytes.call("#{label}/#{i}", 128).bytes
    candidate[0] |= 0xc0
    candidate[-1] |= 1
    p = OpenSSL::BN.new(candidate.pack("C*"), 2)
    break p if (p - 1) % e != 0 && p.prime?
  end
end

p = prime.call("p")
q = prime.call("q")
d = e.mod_inverse((p - 1) * (q - 1))
fields = [0, p * q, e, d, p, q, d % (p - 1), d % (q - 1), q.mod_inverse(p)]
der = OpenSSL::ASN1::Sequence(fields.map { |n| OpenSSL::ASN1::Integer(OpenSSL::BN.new(n)) }).to_der
ENV["LAGO_RSA_PRIVATE_KEY"] = Base64.strict_encode64(OpenSSL::PKey::RSA.new(der).to_pem)
exec(*ARGV)
