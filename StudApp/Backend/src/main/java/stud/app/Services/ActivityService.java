package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.Entities.Activity;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.ActivityRepo;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ActivityService {

    private final ActivityRepo repo;

    @Transactional(readOnly = true)
    public List<Activity> getAll() {
        return repo.findAll();
    }

    @Transactional(readOnly = true)
    public Activity getEntity(Long id) {
        return repo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Activity not found: " + id));
    }

    public Activity addEntity(Activity activity) {
        return repo.save(activity);
    }

    public void removeEntity(Long id) {
        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("Activity not found: " + id);
        }
        repo.deleteById(id);
    }

    public Activity updateEntity(Long id, Activity incoming) {
        Activity existing = getEntity(id);
        existing.setNumber(incoming.getNumber());
        existing.setSemester(incoming.getSemester());
        existing.setActivityType(incoming.getActivityType());
        return repo.save(existing);
    }
}
