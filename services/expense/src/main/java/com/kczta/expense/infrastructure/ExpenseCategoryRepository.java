package com.kczta.expense.infrastructure;

import com.kczta.expense.domain.ExpenseCategory;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.UUID;

@ApplicationScoped
public class ExpenseCategoryRepository implements PanacheRepositoryBase<ExpenseCategory, UUID> {}
