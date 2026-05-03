package hmac

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
)

type Validator struct {
	secrets map[string]string
}

func NewValidator(secrets map[string]string) *Validator {
	return &Validator{secrets: secrets}
}

func (v *Validator) Validate(provider string, payload []byte, signature string) bool {
	if signature == "" {
		return false
	}
	secret, ok := v.secrets[provider]
	if !ok {
		secret = v.secrets["stripe"]
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(payload)
	return hmac.Equal([]byte(signature), []byte(hex.EncodeToString(mac.Sum(nil))))
}
