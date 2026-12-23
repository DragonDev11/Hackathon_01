package stud.app;

import org.junit.jupiter.api.Test;
import stud.app.Exceptions.BadRequestException;
import stud.app.Security.PasswordUtil;

import static org.junit.jupiter.api.Assertions.*;

class PasswordUtilTest {

    @Test
    void hashesAndVerifiesCompliantPassword() {
        String raw = "StudApp#2026";
        String hashed = PasswordUtil.hash(raw);
        assertNotEquals(raw, hashed);
        assertTrue(PasswordUtil.matches(raw, hashed));
        assertFalse(PasswordUtil.matches("Wrong#2026", hashed));
    }

    @Test
    void rejectsNonCompliantPasswords() {
        assertThrows(BadRequestException.class, () -> PasswordUtil.validatePolicy("short1!"));
        assertThrows(BadRequestException.class, () -> PasswordUtil.validatePolicy("alllowercase1!"));
        assertThrows(BadRequestException.class, () -> PasswordUtil.validatePolicy("ALLUPPERCASE1!"));
        assertThrows(BadRequestException.class, () -> PasswordUtil.validatePolicy("NoDigitsHere!"));
        assertThrows(BadRequestException.class, () -> PasswordUtil.validatePolicy("NoSpecial1234"));
    }
}
